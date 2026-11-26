import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateAttendanceDto {
  // Jika frontend mengirim waktu lokal saat tombol absen ditekan, pakai itu;
  // jika kosong, backend otomatis pakai waktu server saat ini.
  @IsOptional()
  @IsDateString()
  attendanceTime?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}