import { Response, NextFunction } from 'express';
import { AuthRequest, authenticateToken } from './auth';
import { User } from '../models/User';

export type AdminRole =
    | 'super_admin'
    | 'admin'
    | 'content_manager'
    | 'marketing_manager'
    | 'support_manager'
    | 'analyst';

const ADMIN_ROLES: AdminRole[] = [
    'super_admin',
    'admin',
    'content_manager',
    'marketing_manager',
    'support_manager',
    'analyst',
];

export interface AdminAuthRequest extends AuthRequest {
    adminUser?: {
        id: string;
        email: string;
        name: string;
        role: AdminRole;
        isAdmin: boolean;
    };
}

export const adminAuth = async (req: AdminAuthRequest, res: Response, next: NextFunction) => {
    authenticateToken(req, res, async () => {
        try {
            if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

            const user = await User.findById(req.user.id).lean();
            if (!user) {
                return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
            }

            const userRole = (user as any).role as string | undefined;
            const isLegacyAdmin = Boolean((user as any).isAdmin);
            const hasAdminRole = Boolean(userRole && ADMIN_ROLES.includes(userRole as AdminRole));

            if (!isLegacyAdmin && !hasAdminRole) {
                return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
            }

            const effectiveRole: AdminRole = hasAdminRole
                ? (userRole as AdminRole)
                : 'super_admin';

            req.adminUser = {
                id: String((user as any)._id),
                email: (user as any).email,
                name: (user as any).name,
                role: effectiveRole,
                isAdmin: true,
            };

            next();
        } catch (error) {
            console.error('Admin Auth Error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    });
};

export const requireRoles = (...allowedRoles: AdminRole[]) => {
    return (req: AdminAuthRequest, res: Response, next: NextFunction) => {
        if (!req.adminUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (req.adminUser.role === 'super_admin' || allowedRoles.includes(req.adminUser.role)) {
            return next();
        }
        return res.status(403).json({
            message: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}`,
        });
    };
};
