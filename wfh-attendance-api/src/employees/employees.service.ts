import {
    BadRequestException,
    Injectable,
    NotFoundException,
    OnModuleInit,
  } from '@nestjs/common';
  import { InjectRepository } from '@nestjs/typeorm';
  import * as bcrypt from 'bcrypt';
  import { Repository } from 'typeorm';
  import { CreateEmployeeDto } from './dto/create-employee.dto';
  import { UpdateEmployeeDto } from './dto/update-employee.dto';
  import { Employee } from './entities/employee.entity';
  
  @Injectable()
  export class EmployeesService implements OnModuleInit {
    constructor(
      @InjectRepository(Employee)
      private readonly employeeRepo: Repository<Employee>,
    ) {}
  
    // Membuat akun default HRD & Karyawan jika tabel masih kosong
    async onModuleInit() {
      const count = await this.employeeRepo.count();
      if (count === 0) {
        const defaultPassword = await bcrypt.hash('password123', 10);
  
        await this.employeeRepo.save([
          {
            nip: 'HRD001',
            fullName: 'Admin HRD Dexa',
            email: 'hrd@dexa.test',
            password: defaultPassword,
            position: 'HR Generalist',
            department: 'Human Resources',
            role: 'HRD',
            isActive: true,
          },
          {
            nip: 'EMP001',
            fullName: 'Budi Santoso',
            email: 'budi@dexa.test',
            password: defaultPassword,
            position: 'Staff Operations',
            department: 'Operations',
            role: 'EMPLOYEE',
            isActive: true,
          },
        ]);
      }
    }
  
    async create(dto: CreateEmployeeDto) {
      const existingEmail = await this.employeeRepo.findOne({
        where: { email: dto.email },
      });
      if (existingEmail) {
        throw new BadRequestException('Email sudah terdaftar');
      }
  
      const existingNip = await this.employeeRepo.findOne({
        where: { nip: dto.nip },
      });
      if (existingNip) {
        throw new BadRequestException('NIP sudah terdaftar');
      }
  
      const hashedPassword = await bcrypt.hash(dto.password, 10);
      const employee = this.employeeRepo.create({
        ...dto,
        password: hashedPassword,
        role: dto.role ?? 'EMPLOYEE',
        isActive: dto.isActive ?? true,
      });
  
      const saved = await this.employeeRepo.save(employee);
      const { password, ...result } = saved;
      return result;
    }
  
    async findAll() {
      const list = await this.employeeRepo.find({
        order: { id: 'ASC' },
      });
      return list.map(({ password, ...rest }) => rest);
    }
  
    async findById(id: number) {
      const employee = await this.employeeRepo.findOne({ where: { id } });
      if (!employee) {
        throw new NotFoundException('Data karyawan tidak ditemukan');
      }
      const { password, ...result } = employee;
      return result;
    }
  
    async findByEmailForAuth(email: string) {
      return this.employeeRepo.findOne({ where: { email } });
    }
  
    async update(id: number, dto: UpdateEmployeeDto) {
      const employee = await this.employeeRepo.findOne({ where: { id } });
      if (!employee) {
        throw new NotFoundException('Data karyawan tidak ditemukan');
      }
  
      if (dto.email && dto.email !== employee.email) {
        const emailTaken = await this.employeeRepo.findOne({
          where: { email: dto.email },
        });
        if (emailTaken) {
          throw new BadRequestException('Email sudah digunakan karyawan lain');
        }
      }
  
      if (dto.nip && dto.nip !== employee.nip) {
        const nipTaken = await this.employeeRepo.findOne({
          where: { nip: dto.nip },
        });
        if (nipTaken) {
          throw new BadRequestException('NIP sudah digunakan karyawan lain');
        }
      }
  
      if (dto.password) {
        employee.password = await bcrypt.hash(dto.password, 10);
      }
  
      Object.assign(employee, {
        nip: dto.nip ?? employee.nip,
        fullName: dto.fullName ?? employee.fullName,
        email: dto.email ?? employee.email,
        position: dto.position ?? employee.position,
        department: dto.department ?? employee.department,
        role: dto.role ?? employee.role,
        isActive: dto.isActive ?? employee.isActive,
      });
  
      const updated = await this.employeeRepo.save(employee);
      const { password, ...result } = updated;
      return result;
    }
    
    async remove(id: number) {
      const employee = await this.employeeRepo.findOne({ where: { id } });
      if (!employee) {
        throw new NotFoundException('Data karyawan tidak ditemukan');
      }
  
      await this.employeeRepo.remove(employee);
      return { message: 'Data karyawan berhasil dihapus', id };
    }
  }