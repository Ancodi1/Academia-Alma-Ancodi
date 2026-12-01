-- phpMyAdmin SQL Dump
-- version 5.1.0
-- https://www.phpmyadmin.net/
--
-- Servidor: localhost:8889
-- Tiempo de generación: 04-04-2022 a las 16:23:18
-- Versión del servidor: 5.7.34
-- Versión de PHP: 8.0.8

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `almamater`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `Alumno`
--

CREATE TABLE `Alumno` (
  `id` int(5) UNSIGNED NOT NULL,
  `nombre` varchar(255) COLLATE utf8_spanish_ci NOT NULL,
  `apellidos` varchar(255) COLLATE utf8_spanish_ci NOT NULL,
  `edad` int(3) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;

--
-- Datos ficticios de prueba para la tabla `Alumno`
--

INSERT INTO `Alumno` (`id`, `nombre`, `apellidos`, `edad`) VALUES
(1, 'ALUMNO', 'FICTICIO 01', 12),
(2, 'ALUMNO', 'FICTICIO 02', 13),
(3, 'ALUMNO', 'FICTICIO 03', 14),
(4, 'ALUMNO', 'FICTICIO 04', 15),
(5, 'ALUMNO', 'FICTICIO 05', 16),
(9, 'ALUMNO', 'FICTICIO 09', 17);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `Asignatura`
--

CREATE TABLE `Asignatura` (
  `id` int(5) UNSIGNED NOT NULL,
  `nombre` varchar(255) COLLATE utf8_spanish_ci NOT NULL,
  `curso` varchar(255) COLLATE utf8_spanish_ci NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;

--
-- Datos ficticios de prueba para la tabla `Asignatura`
--

INSERT INTO `Asignatura` (`id`, `nombre`, `curso`) VALUES
(1, 'ASIGNATURA FICTICIA 01', 'CURSO FICTICIO'),
(2, 'ASIGNATURA FICTICIA 02', 'CURSO FICTICIO'),
(3, 'ASIGNATURA FICTICIA 03', 'CURSO FICTICIO'),
(4, 'ASIGNATURA FICTICIA 04', 'CURSO FICTICIO'),
(5, 'ASIGNATURA FICTICIA 05', 'CURSO FICTICIO'),
(6, 'ASIGNATURA FICTICIA 06', 'CURSO FICTICIO'),
(7, 'ASIGNATURA FICTICIA 07', 'CURSO FICTICIO'),
(8, 'ASIGNATURA FICTICIA 08', 'CURSO FICTICIO'),
(11, 'ASIGNATURA FICTICIA 09', 'CURSO FICTICIO');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `Horario`
--

CREATE TABLE `Horario` (
  `id` int(5) UNSIGNED NOT NULL,
  `idAsignatura` int(5) UNSIGNED NOT NULL,
  `diaSemana` varchar(20) COLLATE utf8_spanish_ci NOT NULL,
  `horaInicio` time NOT NULL,
  `horaFin` time NOT NULL,
  `aula` varchar(50) COLLATE utf8_spanish_ci NOT NULL,
  `profesor` varchar(255) COLLATE utf8_spanish_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;

--
-- Datos ficticios de prueba para la tabla `Horario`
--

INSERT INTO `Horario` (`id`, `idAsignatura`, `diaSemana`, `horaInicio`, `horaFin`, `aula`, `profesor`) VALUES
(1, 1, 'Lunes', '10:00:00', '11:00:00', 'AULA FICTICIA 01', 'DOCENTE FICTICIO 01'),
(2, 2, 'Martes', '10:00:00', '11:00:00', 'AULA FICTICIA 02', 'DOCENTE FICTICIO 02'),
(3, 3, 'Miércoles', '10:00:00', '11:00:00', 'AULA FICTICIA 03', 'DOCENTE FICTICIO 03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `Asistencia`
--

CREATE TABLE `Asistencia` (
  `id` int(5) UNSIGNED NOT NULL,
  `idAlumno` int(5) UNSIGNED NOT NULL,
  `idAsignatura` int(5) UNSIGNED NOT NULL,
  `fecha` date NOT NULL,
  `estado` enum('Presente','Ausente','Justificada') COLLATE utf8_spanish_ci NOT NULL DEFAULT 'Presente'
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;

--
-- Datos ficticios de prueba para la tabla `Asistencia`
--

INSERT INTO `Asistencia` (`id`, `idAlumno`, `idAsignatura`, `fecha`, `estado`) VALUES
(1, 1, 1, '2000-01-01', 'Presente'),
(2, 2, 2, '2000-01-02', 'Ausente'),
(3, 3, 3, '2000-01-03', 'Presente');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `Examen`
--

CREATE TABLE `Examen` (
  `idAlumno` int(5) UNSIGNED NOT NULL,
  `idAsignatura` int(5) UNSIGNED NOT NULL,
  `fecha` date NOT NULL,
  `nota` decimal(10,0) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;

--
-- Datos ficticios de prueba para la tabla `Examen`
--

INSERT INTO `Examen` (`idAlumno`, `idAsignatura`, `fecha`, `nota`) VALUES
(1, 6, '2000-02-01', 5),
(1, 8, '2000-02-02', 6),
(4, 2, '2000-02-03', 7),
(3, 1, '2000-02-04', 8),
(4, 3, '2000-02-05', 9),
(5, 4, '2000-02-06', 10),
(2, 5, '2000-02-07', 5),
(2, 7, '2000-02-08', 6),
(2, 1, '2000-02-09', 7),
(2, 1, '2000-02-10', 8),
(4, 3, '2000-02-11', 9),
(4, 3, '2000-02-12', 10),
(9, 4, '2000-02-13', 5),
(9, 11, '2000-02-14', 6);

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `Alumno`
--
ALTER TABLE `Alumno`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `Asignatura`
--
ALTER TABLE `Asignatura`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `Examen`
--
ALTER TABLE `Examen`
  ADD KEY `idAlumno` (`idAlumno`),
  ADD KEY `idAsignatura` (`idAsignatura`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `Alumno`
--
ALTER TABLE `Alumno`
  MODIFY `id` int(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `Asignatura`
--
ALTER TABLE `Asignatura`
  MODIFY `id` int(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT de la tabla `Horario`
--
ALTER TABLE `Horario`
  ADD PRIMARY KEY (`id`),
  MODIFY `id` int(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `Asistencia`
--
ALTER TABLE `Asistencia`
  ADD PRIMARY KEY (`id`),
  MODIFY `id` int(5) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `Horario`
--
ALTER TABLE `Horario`
  ADD CONSTRAINT `horario_ibfk_1` FOREIGN KEY (`idAsignatura`) REFERENCES `Asignatura` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `Asistencia`
--
ALTER TABLE `Asistencia`
  ADD CONSTRAINT `asistencia_ibfk_1` FOREIGN KEY (`idAlumno`) REFERENCES `Alumno` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `asistencia_ibfk_2` FOREIGN KEY (`idAsignatura`) REFERENCES `Asignatura` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `Examen`
--
ALTER TABLE `Examen`
  ADD CONSTRAINT `examen_ibfk_1` FOREIGN KEY (`idAlumno`) REFERENCES `Alumno` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `examen_ibfk_2` FOREIGN KEY (`idAsignatura`) REFERENCES `Asignatura` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
