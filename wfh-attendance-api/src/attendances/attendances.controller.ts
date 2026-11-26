import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Req,
    UploadedFile,
    UseGuards,
    UseInterceptors,
  } from '@nestjs/common';
  import { FileInterceptor } from '@nestjs/platform-express';
  import { diskStorage } from 'multer';
  import { extname } from 'path';
  import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
  import {
    AttendancesService,
    type UploadedPhotoFile,
  } from './attendances.service';
  import { CreateAttendanceDto } from './dto/create-attendance.dto';
  
  const photoStorage = diskStorage({
    destination: './uploads',
    filename: (_req, file, callback) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      callback(
        null,
        `wfh-${uniqueSuffix}${extname(file.originalname).toLowerCase()}`,
      );
    },
  });
  
  @Controller('attendances')
  @UseGuards(JwtAuthGuard)
  export class AttendancesController {
    constructor(private readonly attendancesService: AttendancesService) {}
  
    @Post('wfh')
    @UseInterceptors(
      FileInterceptor('photo', {
        storage: photoStorage,
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (_req, file, callback) => {
          if (!file.mimetype.match(/^image\/(jpeg|jpg|png|webp)$/)) {
            return callback(
              new BadRequestException(
                'Hanya file gambar (JPG, PNG, WEBP) yang diperbolehkan',
              ),
              false,
            );
          }
          callback(null, true);
        },
      }),
    )
    createWfh(
      @Req() req: { user: { id: number } },
      @Body() dto: CreateAttendanceDto,
      @UploadedFile() file?: UploadedPhotoFile,
    ) {
      return this.attendancesService.createWfhAttendance(req.user.id, dto, file);
    }
  
    @Get('monitoring')
    findAllForMonitoring() {
      return this.attendancesService.findAllForMonitoring();
    }
  
    @Get('my')
    findMyAttendances(@Req() req: { user: { id: number } }) {
      return this.attendancesService.findMyAttendances(req.user.id);
    }

    @Patch(':id/complete')
    completeWfh(
      @Param('id', ParseIntPipe) id: number,
      @Req() req: { user: { id: number } },
    ) {
      return this.attendancesService.completeWfhAttendance(id, req.user.id);
    }
  }