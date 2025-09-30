import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { Product, ProductSchema } from './schemas/product.schema';
import { CategoriesModule } from '../categories/categories.module'; // Để dùng CategoriesService

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
    CategoriesModule, // Import để inject CategoriesService nếu cần
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService], // Export để module khác (như ShoppingCart) sử dụng
})
export class ProductsModule {}