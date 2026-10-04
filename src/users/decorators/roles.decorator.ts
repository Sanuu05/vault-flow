import { SetMetadata } from '@nestjs/common';
import { UserRole } from 'generated/prisma/enums';

export const ROLES_KEY = 'roles';

/** Decorate a route with the minimum roles that may access it. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
