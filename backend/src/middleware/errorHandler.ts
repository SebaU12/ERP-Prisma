import { Request, Response, NextFunction } from 'express';

interface CustomError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = error.statusCode || 500;
  const isOperational = error.isOperational || false;

  console.error(`Error ${statusCode}: ${error.message}`);
  console.error('Stack:', error.stack);

  if (process.env.NODE_ENV === 'development') {
    res.status(statusCode).json({
      success: false,
      message: error.message,
      stack: error.stack,
      isOperational,
      timestamp: new Date().toISOString()
    });
  } else {
    if (isOperational) {
      res.status(statusCode).json({
        success: false,
        message: error.message,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        timestamp: new Date().toISOString()
      });
    }
  }
};
