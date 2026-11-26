import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
  } from 'typeorm';
  import { Attendance } from '../../attendances/entities/attendance.entity';
  
  export type UserRole = 'EMPLOYEE' | 'HRD';
  
  @Entity('employees')
  export class Employee {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ unique: true, length: 30 })
    nip: string;
  
    @Column({ length: 120 })
    fullName: string;
  
    @Column({ unique: true, length: 120 })
    email: string;
  
    @Column()
    password: string;
  
    @Column({ length: 80 })
    position: string;
  
    @Column({ length: 80 })
    department: string;
  
    @Column({ type: 'varchar', length: 20, default: 'EMPLOYEE' })
    role: UserRole;
  
    @Column({ default: true })
    isActive: boolean;
  
    @OneToMany(() => Attendance, (attendance) => attendance.employee)
    attendances: Attendance[];
  
    @CreateDateColumn()
    createdAt: Date;
  
    @UpdateDateColumn()
    updatedAt: Date;
  }