import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import { join } from 'path';
import { Between, Repository } from 'typeorm';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { Attendance } from './entities/attendance.entity';

export interface UploadedPhotoFile {
  filename: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
  ) {}

  private getWibDayRange(date: Date): { startOfDay: Date; endOfDay: Date } {
    // Konversi ke tanggal WIB (UTC+7) agar batas hari konsisten
    const wibOffsetMs = 7 * 60 * 60 * 1000;
    const wibDate = new Date(date.getTime() + wibOffsetMs);
    const year = wibDate.getUTCFullYear();
    const month = wibDate.getUTCMonth();
    const day = wibDate.getUTCDate();

    const startOfDay = new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - wibOffsetMs);
    const endOfDay = new Date(Date.UTC(year, month, day, 23, 59, 59, 999) - wibOffsetMs);
    return { startOfDay, endOfDay };
  }

  private removeUploadedFile(filename?: string) {
    if (!filename) return;
    const filePath = join(process.cwd(), 'uploads', filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  async createWfhAttendance(
    employeeId: number,
    dto: CreateAttendanceDto,
    file?: UploadedPhotoFile,
  ) {
    if (!file) {
      throw new BadRequestException('Foto bukti WFH wajib di-upload');
    }

    const capturedTime = dto.attendanceTime
      ? new Date(dto.attendanceTime)
      : new Date();

    if (Number.isNaN(capturedTime.getTime())) {
      this.removeUploadedFile(file.filename);
      throw new BadRequestException('Format tanggal & waktu absensi tidak valid');
    }

    // Cek apakah sudah absen di tanggal yang sama
    const { startOfDay, endOfDay } = this.getWibDayRange(capturedTime);
    const existingToday = await this.attendanceRepo.findOne({
      where: {
        employeeId,
        attendanceTime: Between(startOfDay, endOfDay),
      },
    });

    if (existingToday) {
      this.removeUploadedFile(file.filename);
      throw new BadRequestException(
        'Anda sudah melakukan absensi WFH hari ini. Maksimal 1x absensi per hari.',
      );
    }

    const attendance = this.attendanceRepo.create({
      employeeId,
      attendanceTime: capturedTime,
      checkOutTime: null,
      photoUrl: `/uploads/${file.filename}`,
      notes: dto.notes,
    });

    return this.attendanceRepo.save(attendance);
  }

  async completeWfhAttendance(attendanceId: number, employeeId: number) {
    const attendance = await this.attendanceRepo.findOne({
      where: { id: attendanceId },
    });

    if (!attendance) {
      throw new NotFoundException('Data absensi tidak ditemukan');
    }

    if (attendance.employeeId !== employeeId) {
      throw new ForbiddenException(
        'Anda tidak berhak menyelesaikan absensi milik karyawan lain',
      );
    }

    if (attendance.checkOutTime) {
      throw new BadRequestException('Pekerjaan pada absensi ini sudah diselesaikan');
    }

    const now = new Date();
    const checkOutDate =
      now.getTime() > new Date(attendance.attendanceTime).getTime()
        ? now
        : new Date(attendance.attendanceTime);

    attendance.checkOutTime = checkOutDate;
    return this.attendanceRepo.save(attendance);
  }

  async findAllForMonitoring() {
    return this.attendanceRepo.find({
      relations: {
        employee: true,
      },
      order: { attendanceTime: 'DESC' },
      select: {
        id: true,
        employeeId: true,
        attendanceTime: true,
        checkOutTime: true,
        photoUrl: true,
        notes: true,
        createdAt: true,
        employee: {
          id: true,
          nip: true,
          fullName: true,
          email: true,
          position: true,
          department: true,
        },
      },
    });
  }

  async findMyAttendances(employeeId: number) {
    return this.attendanceRepo.find({
      where: { employeeId },
      order: { attendanceTime: 'DESC' },
    });
  }
}