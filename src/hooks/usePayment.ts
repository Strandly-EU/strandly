async function verifyToken(token: string): Promise<any> {
  try {
    const { verifyToken: clerkVerifyToken } = await import('@clerk/backend');

    // Automatically uses Clerk JWKS for RS256 template-issued tokens
    const payload = await clerkVerifyToken(token);

    const userId = payload.sub;

    if (!userId) {
      throw new Error('Invalid token: No user ID found');
    }

    return {
      id: userId,
      email: payload.email,
      role: payload.role || 'user',
      sessionId: payload.sid,
    };
  } catch (error: any) {
    logger.warn('Token verification failed', {
      error: error.message,
    });
    throw new Error('Invalid or expired token');
  }
}
