import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from 'generated/prisma/enums';
import { ROLES_KEY } from '../decorators/roles.decorator';

const ROLE_RANK: Record<UserRole, number> = {
    [UserRole.WAREHOUSE_STAFF]: 0,
    [UserRole.ADMIN]: 1,
    [UserRole.OWNER]: 2,
};

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        // No @Roles() on the route → no role restriction
        if (!requiredRoles || requiredRoles.length === 0) return true;

        const { user } = context.switchToHttp().getRequest();
        if (!user) throw new ForbiddenException('Not authenticated.');
        console.log({ user })
        const callerRank = ROLE_RANK[user.role as UserRole] ?? -1;
        const hasAccess = requiredRoles.some((r) => callerRank >= ROLE_RANK[r]);

        if (!hasAccess) {
            throw new ForbiddenException(
                `This action requires one of the following roles: ${requiredRoles.join(', ')}.`,
            );
        }

        return true;
    }
}
