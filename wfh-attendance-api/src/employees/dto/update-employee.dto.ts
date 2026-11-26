import {
    IsBoolean,
    IsEmail,
    IsIn,
    IsOptional,
    IsString,
    MinLength,
  } from 'class-validator';
  
  export class UpdateEmployeeDto {
    @IsOptional()
    @IsString()
    nip?: string;
  
    @IsOptional()
    @IsString()
    fullName?: string;
  
    @IsOptional()
    @IsEmail()
    email?: string;
  
    @IsOptional()
    @IsString()
    @MinLength(6)
    password?: string;
  
    @IsOptional()
    @IsString()
    position?: string;
  
    @IsOptional()
    @IsString()
    department?: string;
  
    @IsOptional()
    @IsIn(['EMPLOYEE', 'HRD'])
    role?: 'EMPLOYEE' | 'HRD';
  
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
  }