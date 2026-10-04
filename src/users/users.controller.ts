import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto, GetUsersDto, LoginDto, UpdateUserDto } from './dto/user.dto';
import { Public } from './decorators/public.decorator';
import { AuthenticatedUser, CurrentUser } from './decorators/current-decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { UserRole } from 'generated/prisma/enums';

@Controller('api/v1/user')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
    constructor(private readonly userService: UsersService) { }

    // ─────────────────────────────────────────────────
    // PUBLIC ROUTES
    // ─────────────────────────────────────────────────

    // 🔓 Register — used during onboarding only
    @Public()
    @Post()
    create(@Body() dto: CreateUserDto) {
        return this.userService.createUser(dto);
    }

    // 🔓 Login
    @Public()
    @HttpCode(HttpStatus.OK)
    @Post('login')
    login(@Body() dto: LoginDto) {
        return this.userService.login(dto);
    }

    // ─────────────────────────────────────────────────
    // PROTECTED ROUTES — any authenticated user
    // ─────────────────────────────────────────────────

    // 🔒 Own profile (every role)
    @Get('me')
    getProfile(@CurrentUser() user: AuthenticatedUser) {
        return user;
    }

    // ─────────────────────────────────────────────────
    // PROTECTED ROUTES — ADMIN or OWNER only
    // ─────────────────────────────────────────────────

    // 🔒 List team members
    @Get()
    @Roles(UserRole.ADMIN, UserRole.OWNER)
    findAll(@Req() req: any, @Query() query: GetUsersDto) {
        const organizationId = req.user.organizationId;
        return this.userService.findAll({ ...query, organizationId });
    }

    // 🔒 Single team member by ID
    @Get(':id')
    @Roles(UserRole.ADMIN, UserRole.OWNER)
    findOne(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
        return this.userService.findOne(req.user.organizationId, { id });
    }

    // 🔒 Update name / role / password
    //    Service enforces: ADMIN cannot touch OWNER accounts or promote to OWNER
    @Patch(':id')
    @Roles(UserRole.ADMIN, UserRole.OWNER)
    update(
        @Req() req: any,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateUserDto,
    ) {
        return this.userService.updateUser(req.user.organizationId, req.user.id, req.user.role, id, dto);
    }

    // ─────────────────────────────────────────────────
    // PROTECTED ROUTES — OWNER only
    // ─────────────────────────────────────────────────

    // 🔒 Delete user — OWNER only, cannot delete self
    @HttpCode(HttpStatus.NO_CONTENT)
    @Delete(':id')
    @Roles(UserRole.OWNER)
    remove(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
        return this.userService.deleteUser(req.user.organizationId, req.user.id, id);
    }
}
