
import { EventEmitter } from 'events';

// Define a type for the context of the security rule that failed
export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  requestResourceData?: any; // The data being written/updated
};

// Create a custom error class that extends Error
export class FirestorePermissionError extends Error {
  public context: SecurityRuleContext;

  constructor(context: SecurityRuleContext) {
    const message = `Firestore Permission Denied: The following request was denied by Firestore security rules.`;
    super(message);
    this.name = 'FirestorePermissionError';
    this.context = context;

    // This is to make the error object more readable in the console
    Object.defineProperty(this, 'message', {
      enumerable: false,
      writable: true,
    });
  }

  // A custom toJSON method to control what gets stringified
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      context: this.context,
      stack: this.stack,
    };
  }
}

// Create a singleton event emitter
class ErrorEmitter extends EventEmitter {}
export const errorEmitter = new ErrorEmitter();

/**
 * A centralized function to handle Firestore errors.
 * It checks for permission-denied errors and emits a custom, more informative error.
 * @param serverError The original error from Firestore.
 * @param context The context of the operation that failed.
 */
export function handleFirestoreError(serverError: any, context: SecurityRuleContext) {
  if (serverError.code === 'permission-denied') {
    const permissionError = new FirestorePermissionError(context);
    errorEmitter.emit('permission-error', permissionError);
  } else {
    // For other types of errors, you might want to log them differently
    console.error("An unexpected Firestore error occurred:", serverError);
  }
}
