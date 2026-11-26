import {
    IsBoolean,
    IsEmail,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    MinLength,
  } from 'class-validator';
  
  export class CreateEmployeeDto {
    @IsString()
    @IsNotEmpty()
    nip: string;
  
    @IsString()
    @IsNotEmpty()
    fullName: string;
  
    @IsEmail()
    email: string;
  
    @IsString()
    @MinLength(6)
    password: string;
  
    @IsString()
    @IsNotEmpty()
    position: string;
  
    @IsString()
    @IsNotEmpty()
    department: string;
  
    @IsOptional()
    @IsIn(['EMPLOYEE', 'HRD'])
    role?: 'EMPLOYEE' | 'HRD';
  
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
  }