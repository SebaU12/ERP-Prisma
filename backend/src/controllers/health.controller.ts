import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const checkHealth = async (req: Request, res: Response) => {
  try {
    const timestamp = new Date().toISOString();
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();

    res.status(200).json({
      success: true,
      message: 'API funcionando correctamente',
      data: {
        timestamp,
        uptime: `${Math.floor(uptime / 60)} minutos ${Math.floor(uptime % 60)} segundos`,
        memory: {
          rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
          heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
          heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)} MB`
        },
        nodeVersion: process.version,
        platform: process.platform
      }
    });
  } catch (error) {
    console.error('Error en checkHealth:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const checkDatabase = async (req: Request, res: Response) => {
  let dbStatus = {
    connected: false,
    responseTime: 0,
    error: null as string | null,
    tablesCount: 0,
    timestamp: new Date().toISOString()
  };

  try {
    const startTime = Date.now();
    
    await prisma.$connect();
    
    const tables = await prisma.$queryRaw`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ` as Array<{ count: bigint }>;
    
    const endTime = Date.now();
    
    dbStatus.connected = true;
    dbStatus.responseTime = endTime - startTime;
    dbStatus.tablesCount = Number(tables[0]?.count) || 0;

    res.status(200).json({
      success: true,
      message: 'Conexion a base de datos exitosa',
      data: dbStatus
    });

  } catch (error) {
    console.error('Error en checkDatabase:', error);
    
    dbStatus.error = error instanceof Error ? error.message : 'Error desconocido';
    
    res.status(503).json({
      success: false,
      message: 'Error de conexion a base de datos',
      data: dbStatus,
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  } finally {
    await prisma.$disconnect();
  }
};
