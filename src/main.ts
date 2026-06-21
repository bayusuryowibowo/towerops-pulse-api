import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const httpLogger = new Logger('HttpRequest');
  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api/v1');
  const appEnv = configService.get<string>('app.env', 'development');
  const appName = configService.get<string>('app.name', 'TowerOps Pulse API');
  const port = configService.get<number>('app.port', 3001);

  app.use(
    helmet({
      contentSecurityPolicy: appEnv === 'production' ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(compression());
  app.use('/docs', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    const startedAt = Date.now();
    const url = req.originalUrl || req.url;

    httpLogger.log(
      `request:start method=${req.method} url=${url} query=${JSON.stringify(
        req.query,
      )}`,
    );

    res.on('finish', () => {
      httpLogger.log(
        `request:done method=${req.method} url=${url} status=${
          res.statusCode
        } durationMs=${Date.now() - startedAt}`,
      );
    });

    res.on('close', () => {
      if (!res.writableEnded) {
        httpLogger.warn(
          `request:closed method=${req.method} url=${url} durationMs=${
            Date.now() - startedAt
          }`,
        );
      }
    });

    next();
  });
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:5173',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173',
    ],
    credentials: true,
  });
  app.setGlobalPrefix(apiPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
      transform: true,
      whitelist: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle(appName)
    .setDescription(
      'Modular-monolith API for real-time telco tower monitoring.',
    )
    .setVersion('1.0')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument);

  await app.listen(port);
}
bootstrap();
