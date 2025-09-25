import { NextResponse } from 'next/server';
import jwt, { JwtPayload } from 'jsonwebtoken';

interface AuthPayload extends JwtPayload {
  userId: string;
  tenantId: string;
  role: string;
}

// This new version correctly passes the "context" (which contains params) to our route handlers
export const withAuth = (
  handler: (
    request: Request,
    payload: AuthPayload,
    context: { params: any }
  ) => Promise<NextResponse>
) => {
  return async (request: Request, context: { params: any }) => {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET as string
      ) as AuthPayload;
      
      return handler(request, decoded, context);
    } catch (error) {
      return NextResponse.json(
        { message: 'Invalid or expired token' },
        { status: 401 }
      );
    }
  };
};