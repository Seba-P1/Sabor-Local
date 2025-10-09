

export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete' | 'write';
  requestResourceData?: any;
};

/**
 * A custom error class to represent Firestore permission errors with rich context.
 * This helps in debugging security rules by providing detailed information about the failed request.
 */
export class FirestorePermissionError extends Error {
  public context: SecurityRuleContext;

  constructor(context: SecurityRuleContext) {
    const message = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules:\n${JSON.stringify({
      operation: context.operation,
      path: context.path,
      ...(context.requestResourceData && { resource: context.requestResourceData }),
    }, null, 2)}`;

    super(message);
    this.name = 'FirestorePermissionError';
    this.context = context;

    // This is to make the error visible in the Next.js dev overlay
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        throw this;
      }, 0);
    }
  }
}
