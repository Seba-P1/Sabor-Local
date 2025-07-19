
// This function clears all app-related data from localStorage.
export const clearAppData = () => {
  if (typeof window !== 'undefined') {
    try {
      // List of all keys used by the app in localStorage
      const appKeys = [
        'saborlocalrc-sellers',
        'saborlocalrc-products',
        'saborlocalrc-orders',
        'saborlocalrc-buyers',
        'saborlocalrc-delivery-persons',
        'saborlocalrc-shipping-alerts',
        'saborlocalrc-ratings',
        // Next-themes uses this key
        'theme',
      ];
      
      // Clear app-specific keys
      appKeys.forEach(key => localStorage.removeItem(key));

      // Clear all cart data for any potential users
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('saborlocalrc-cart-')) {
          localStorage.removeItem(key);
        }
      });
      
      console.log('App data cleared from localStorage.');
    } catch (error) {
      console.error('Failed to clear app data from localStorage:', error);
    }
  }
};
