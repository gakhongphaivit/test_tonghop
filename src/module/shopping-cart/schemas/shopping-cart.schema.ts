import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { User } from '../../user/schemas/user.schema';
import { Product } from '../../products/schemas/product.schema';

export type ShoppingCartDocument = ShoppingCart & Document;

@Schema({ timestamps: true })
export class ShoppingCart extends Document {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  user: User | string;

  @Prop({
    type: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      quantity: { type: Number, required: true, min: 1 },
    }],
    default: [],
  })
  items: { product: Product | string; quantity: number }[];

  @Prop({ default: false })
  isCheckedOut: boolean; // Trạng thái đã đặt hàng
}

export const ShoppingCartSchema = SchemaFactory.createForClass(ShoppingCart);