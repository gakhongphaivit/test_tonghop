import { Controller, Get, Post, Body, Param, Patch, Delete, UseGuards } from '@nestjs/common';
import { ShoppingCartService } from './shopping-cart.service';
import { AddToCartDto } from './dtos/add-to-cart.dto';
import { UpdateCartItemDto } from './dtos/update-cart-item.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/role.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';   

@Controller('shopping-cart')
@UseGuards(JwtAuthGuard)
export class ShoppingCartController {
  constructor(private readonly shoppingCartService: ShoppingCartService) {}

  @Get()
  async findByUser(@GetUser('id') userId: string) {
    return this.shoppingCartService.findByUser(userId);
  }

  @Post('add')
  async addToCart(@GetUser('id') userId: string, @Body() addToCartDto: AddToCartDto) {
    return this.shoppingCartService.addToCart(userId, addToCartDto);
  }

  @Patch('update')
  async updateQuantity(@GetUser('id') userId: string, @Body() updateCartItemDto: UpdateCartItemDto) {
    return this.shoppingCartService.updateQuantity(userId, updateCartItemDto);
  }

  @Delete('remove/:productId')
  async removeItem(@GetUser('id') userId: string, @Param('productId') productId: string) {
    return this.shoppingCartService.removeItem(userId, productId);
  }

  @Delete('clear')
  async clearCart(@GetUser('id') userId: string) {
    return this.shoppingCartService.clearCart(userId);
  }

  @Post('checkout')
  async checkout(@GetUser('id') userId: string) {
    return this.shoppingCartService.checkout(userId);
  }
}