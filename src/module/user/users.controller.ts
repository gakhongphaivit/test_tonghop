import { Controller, Get, Param, Patch, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @UseGuards(JwtAuthGuard) 

  // GET /users → hiển thị tất cả user
  @Get()
  async getAllUsers() {
    return this.usersService.findAll();
  }

  // PATCH /users/:id/status → thay đổi trạng thái user
  @Patch(':id/status')
  async changeUserStatus(
    @Param('id') id: string,
    @Body('status') status: boolean,
  ) {
    return this.usersService.changeStatus(id, status);
  }
}
