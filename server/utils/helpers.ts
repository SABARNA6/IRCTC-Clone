export const generatePNR = (): string => {
  return 'PNR' + Date.now().toString().slice(-10);
};

export const generateOrderNumber = (): string => {
  return 'ORD' + Date.now().toString() + Math.random().toString(36).substr(2, 5).toUpperCase();
};

export const successResponse = (data: any, message = 'Success') => {
  return { success: true, message, data };
};

export const errorResponse = (message: string, statusCode = 400) => {
  return { success: false, message, statusCode };
};
