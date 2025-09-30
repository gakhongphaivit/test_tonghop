import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true })
  fullName: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop()
  address: string;

  @Prop()
  phone: string;

  @Prop({ default: true })
  status: boolean; 

  @Prop({ default: 'USER' }) 
  role: string; 
}

export const UserSchema = SchemaFactory.createForClass(User);
