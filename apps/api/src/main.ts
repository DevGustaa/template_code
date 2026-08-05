import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  // Troca o logger padrão do Nest pelo pino configurado em app.module.ts —
  // sem isso, LoggerModule fica no package.json e nunca é usado (era
  // exatamente o estado do Nexus antes desta mudança).
  app.useLogger(app.get(Logger));

  app.use(helmet());
  app.enableCors({ origin: process.env.FRONT_URL });

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // whitelist: remove chaves que não existem no DTO. forbidNonWhitelisted:
  // rejeita a request em vez de só ignorar — sem ValidationPipe global os
  // decorators do class-validator nas DTOs são decoração inerte (era
  // exatamente o estado do Nexus antes desta mudança). transform: aplica
  // os `@Transform`/conversões antes da validação.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);

  // Só ligar se a API estiver atrás de um proxy confiável — sem proxy na
  // frente, isso permite forjar o IP via X-Forwarded-For.
  if (configService.get<boolean>('TRUST_PROXY')) {
    app.set('trust proxy', 1);
  }

  if (configService.get<boolean>('SWAGGER_ENABLED')) {
    const config = new DocumentBuilder()
      .setTitle(configService.get<string>('APP_NAME') ?? 'API')
      .setDescription('Documentação dos endpoints da API')
      .setVersion('1.0')
      .addBearerAuth()
      // Sem addApiKey('service-key'): este app não recebe service key do
      // browser — quem guarda a chave do Nexus é o BFF (ver auth.module.ts).
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  const port = configService.get<number>('PORT') ?? 3001;
  await app.listen(port);
}

void bootstrap();
