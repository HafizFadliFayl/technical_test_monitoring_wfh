import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
  } from 'typeorm';
  import { Employee } from '../../employees/entities/employee.entity';
  
  @Entity('attendances')
  export class Attendance {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column()
    employeeId: number;
  
    @ManyToOne(() => Employee, (employee) => employee.attendances, {
      onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'employeeId' })
    employee: Employee;
  
    // Tanggal & waktu absensi di-capture saat karyawan melakukan absen WFH
    @Column({ type: 'datetime' })
    attendanceTime: Date;

    // checkout time
    @Column({ type: 'datetime', nullable: true })
    checkOutTime: Date | null;
  
    // Path atau URL foto bukti bekerja di rumah (misal: /uploads/wfh-12345.jpg)
    @Column({ length: 255 })
    photoUrl: string;
  
    @Column({ type: 'text', nullable: true })
    notes?: string;
  
    @CreateDateColumn()
    createdAt: Date;
  }