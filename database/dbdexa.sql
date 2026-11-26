-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 26, 2026 at 03:06 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `dbdexa`
--

-- --------------------------------------------------------

--
-- Table structure for table `attendances`
--

CREATE TABLE `attendances` (
  `id` int(11) NOT NULL,
  `employeeId` int(11) NOT NULL,
  `attendanceTime` datetime NOT NULL,
  `photoUrl` varchar(255) NOT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `checkOutTime` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attendances`
--

INSERT INTO `attendances` (`id`, `employeeId`, `attendanceTime`, `photoUrl`, `notes`, `createdAt`, `checkOutTime`) VALUES
(1, 2, '2026-11-25 13:33:41', '/uploads/wfh-1795588421932-892024.jpeg', 'mengerjakan tugas tugas pekerjaan wajib harian', '2026-11-25 13:33:41.953908', '2026-11-25 15:54:02'),
(3, 2, '2026-11-25 16:16:56', '/uploads/wfh-1795598217000-859744.png', 'Every person in this city go to the party except me, hush hush', '2026-11-25 16:16:57.020358', '2026-11-26 11:27:16'),
(4, 2, '2026-11-26 15:22:45', '/uploads/wfh-1795681365516-906772.png', NULL, '2026-11-26 15:22:45.681987', '2026-11-26 15:28:07');

-- --------------------------------------------------------

--
-- Table structure for table `employees`
--

CREATE TABLE `employees` (
  `id` int(11) NOT NULL,
  `nip` varchar(30) NOT NULL,
  `fullName` varchar(120) NOT NULL,
  `email` varchar(120) NOT NULL,
  `password` varchar(255) NOT NULL,
  `position` varchar(80) NOT NULL,
  `department` varchar(80) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'EMPLOYEE',
  `isActive` tinyint(4) NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `employees`
--

INSERT INTO `employees` (`id`, `nip`, `fullName`, `email`, `password`, `position`, `department`, `role`, `isActive`, `createdAt`, `updatedAt`) VALUES
(1, 'HRD001', 'Admin HRD Dexa', 'hrd@dexa.test', '$2b$10$eUIoJaBp851g5pHjR1VQ3eSXxusfACwnoTpUk0gBhYBK4Z64zG.mC', 'HR Generalist', 'Human Resources', 'HRD', 1, '2026-11-22 17:54:27.421391', '2026-11-22 17:54:27.421391'),
(2, 'EMP001', 'Budi Santoso', 'budi@dexa.test', '$2b$10$eUIoJaBp851g5pHjR1VQ3eSXxusfACwnoTpUk0gBhYBK4Z64zG.mC', 'Staff Operations', 'Operations', 'EMPLOYEE', 1, '2026-11-22 17:54:27.437092', '2026-11-22 17:54:27.437092'),
(6, 'EMP004', 'Nur', 'nur@dexa.test', '$2b$10$BL43m/WmPCjiUlMmcA9wdeLYuK0asRzC0lngAuKcx1zwBNizjmLr6', 'Staff Finance', 'Finance', 'EMPLOYEE', 1, '2026-11-26 15:25:55.627328', '2026-11-26 15:25:55.627328');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attendances`
--
ALTER TABLE `attendances`
  ADD PRIMARY KEY (`id`),
  ADD KEY `FK_4a9f77d05b9c764ff1053401cdd` (`employeeId`);

--
-- Indexes for table `employees`
--
ALTER TABLE `employees`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `IDX_6c89fe49f2d13f97c43774b25e` (`nip`),
  ADD UNIQUE KEY `IDX_765bc1ac8967533a04c74a9f6a` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attendances`
--
ALTER TABLE `attendances`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `employees`
--
ALTER TABLE `employees`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attendances`
--
ALTER TABLE `attendances`
  ADD CONSTRAINT `FK_4a9f77d05b9c764ff1053401cdd` FOREIGN KEY (`employeeId`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
