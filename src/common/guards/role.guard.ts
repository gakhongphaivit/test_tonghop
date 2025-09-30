import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt'; // Nếu dùng JWT để lấy user từ token

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector, private jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) {
      return true; // Không có role yêu cầu, cho phép truy cập
    }
    const request = context.switchToHttp().getRequest();
    const user = request.user; // Giả sử user được gắn vào request từ JwtAuthGuard
    return user && requiredRoles.some((role) => user.role === role);
  }
}