import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument } from './schemas/order.schema';
import { CreateOrderDto } from './dtos/create-order.dto';
import { UpdateOrderStatusDto } from './dtos/update-order-status.dto';
import { UsersService } from '../user/users.service';
import { ProductsService } from '../products/products.service';
import { ShoppingCartService } from '../shopping-cart/shopping-cart.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    private usersService: UsersService,
    private productsService: ProductsService,
    private shoppingCartService: ShoppingCartService,
  ) {}

  async findAllByUser(userId: string): Promise<OrderDocument[]> {
    const orders = await this.orderModel.find({ user: userId }).populate('items.product').exec();
    if (!orders.length) {
      throw new NotFoundException(`No orders found for user ${userId}`);
    }
    return orders;
  }

  async create(userId: string, createOrderDto: CreateOrderDto): Promise<OrderDocument> {
    const cart = await this.shoppingCartService.findByUser(userId);
    if (cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const items = await Promise.all(
      createOrderDto.items.map(async (item) => {
        const product = await this.productsService.findOne(item.productId);
        if (product.stock < item.quantity) {
          throw new BadRequestException(`Insufficient stock for product ${item.productId}`);
        }
        return {
          product: item.productId,
          quantity: item.quantity,
          price: product.price,
        };
      })
    );

    const total = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    for (const item of items) {
      const product = await this.productsService.findOne(item.product);
      product.stock -= item.quantity;
      await this.productsService.update(item.product.toString(), { stock: product.stock });
    }

    const newOrder = new this.orderModel({
      user: userId,
      items,
      total,
      status: 'pending',
    });
    const order = await newOrder.save();

    await this.shoppingCartService.clearCart(userId);

    return order.populate('items.product');
  }

  async updateStatus(id: string, updateOrderStatusDto: UpdateOrderStatusDto): Promise<OrderDocument> {
    const order = await this.orderModel.findByIdAndUpdate(
      id,
      { status: updateOrderStatusDto.status },
      { new: true, runValidators: true }
    ).populate('items.product').exec();
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async findOrderDetails(orderId: string): Promise<OrderDocument> {
    const order = await this.orderModel.findById(orderId).populate('items.product').exec();
    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }
    return order;
  }
}