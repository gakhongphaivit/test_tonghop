import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ShoppingCart, ShoppingCartDocument } from './schemas/shopping-cart.schema';
import { AddToCartDto } from './dtos/add-to-cart.dto';
import { UpdateCartItemDto } from './dtos/update-cart-item.dto';
import { UsersService } from '../user/users.service';
import { ProductsService } from '../products/products.service';
import { ProductDocument } from '../products/schemas/product.schema';

@Injectable()
export class ShoppingCartService {
  constructor(
    @InjectModel(ShoppingCart.name) private shoppingCartModel: Model<ShoppingCartDocument>,
    private usersService: UsersService,
    private productsService: ProductsService,
  ) {}

  async findByUser(userId: string): Promise<ShoppingCartDocument> {
    const cart = await this.shoppingCartModel
      .findOne({ user: userId, isCheckedOut: false })
      .populate('items.product')
      .exec();
    if (!cart) {
      const newCart = new this.shoppingCartModel({ user: userId, items: [] });
      return await newCart.save();
    }
    return cart;
  }

  async addToCart(userId: string, addToCartDto: AddToCartDto): Promise<ShoppingCartDocument> {
    const { productId, quantity } = addToCartDto;
    const product = await this.productsService.findOne(productId);
    if (!product.isActive) {
      throw new BadRequestException('Product is inactive');
    }
    if (product.stock < quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    let cart = await this.findByUser(userId);
    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity += quantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    return await cart.save();
  }

  async updateQuantity(userId: string, updateCartItemDto: UpdateCartItemDto): Promise<ShoppingCartDocument> {
    const { productId, quantity } = updateCartItemDto;
    const product = await this.productsService.findOne(productId);
    if (product.stock < quantity) {
      throw new BadRequestException('Insufficient stock');
    }

    const cart = await this.findByUser(userId);
    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);
    if (itemIndex === -1) {
      throw new NotFoundException(`Product ${productId} not in cart`);
    }

    cart.items[itemIndex].quantity = quantity;
    return await cart.save();
  }

  async removeItem(userId: string, productId: string): Promise<ShoppingCartDocument> {
    const cart = await this.findByUser(userId);
    const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);
    if (itemIndex === -1) {
      throw new NotFoundException(`Product ${productId} not in cart`);
    }

    cart.items.splice(itemIndex, 1);
    return await cart.save();
  }

  async clearCart(userId: string): Promise<ShoppingCartDocument> {
    const cart = await this.findByUser(userId);
    cart.items = [];
    return await cart.save();
  }

  async checkout(userId: string): Promise<ShoppingCartDocument> {
    const cart = await this.findByUser(userId);
    if (cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // Kiểm tra stock
    for (const item of cart.items) {
      const product = await this.productsService.findOne(item.product.toString());
      if (product.stock < item.quantity) {
        throw new BadRequestException(`Insufficient stock for ${product.name}`);
      }
    }

    // Cập nhật stock
    for (const item of cart.items) {
      const product = await this.productsService.findOne(item.product.toString());
      product.stock -= item.quantity;
      await this.productsService.update(product.id.toString(), { stock: product.stock });
    }

    cart.isCheckedOut = true;
    const checkedOutCart = await cart.save();

    // Tính total và items bằng Promise.all
    const itemDetails = await Promise.all(
      cart.items.map(async (item) => {
        const product = await this.productsService.findOne(item.product.toString());
        return {
          productId: item.product,
          quantity: item.quantity,
          price: product.price,
          subtotal: item.quantity * product.price,
        };
      })
    );

    const total = itemDetails.reduce((sum, item) => sum + item.subtotal, 0);

    const invoice = {
      userId,
      items: itemDetails,
      total,
      createdAt: new Date(),
    };

    console.log('Invoice:', invoice);

    await this.clearCart(userId);
    return checkedOutCart;
  }
}