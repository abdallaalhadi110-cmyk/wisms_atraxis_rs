# PANTI WISMA ATARAXIS

### Patient Records & Rehabilitation Centre Management System

A web-based information management system designed to support patient administration, psychological rehabilitation, addiction treatment, and aftercare services.

---

## Project Overview

PANTI WISMA ATARAXIS is an internal web application that centralizes patient records and rehabilitation-centre activities in one administrative workspace.

The system helps authorized staff manage patient information, appointments, treatment plans, patient documents, reports, and activity history.

## Main Features

- **Dashboard:** Overview of patient statistics, appointments, active cases, and recovery indicators.
- **Patient Records:** Manage patient profiles, medical information, contact details, and rehabilitation data.
- **Appointments:** Schedule, search, and manage patient appointments.
- **Treatment Plans:** Record treatment goals, interventions, review dates, and progress.
- **Reports:** Generate operational reports and export data to CSV.
- **Document Management:** Upload, view, download, rename, and manage patient files.
- **Dynamic Fields:** Customize patient forms according to administrative requirements.
- **Global Search:** Search across patients, appointments, treatment plans, and form fields.
- **Audit Logs:** Track recorded activities and changes.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5 |
| JavaScript | Vanilla JavaScript |
| Backend | PHP 8 |
| Database | MySQL / MariaDB |
| Database Access | PDO |
| Charts | Chart.js 4.4.3 |
| Icons | Bootstrap Icons |

## User Roles

**Administrator / Clinic Director**
- Manage patient records.
- Manage appointments and treatment plans.
- Manage patient documents.
- Configure dynamic fields.
- Access reports and CSV exports.

**Doctor**
- Manage patient information.
- Manage appointments and treatment plans.
- Update treatment progress.
- Upload and manage patient documents.
- View reports.

## Database Structure

The application uses nine main database tables:

1. `users`
2. `patients`
3. `appointments`
4. `treatment_plans`
5. `patient_files`
6. `patient_file_chunks`
7. `audit_logs`
8. `custom_fields`
9. `flow_history`

## Security

The documented security mechanisms include:

- Password hashing.
- Session-based authentication.
- Role-based authorization.
- CSRF protection.
- PDO prepared statements.
- Input and output validation.
- Protected patient-file access.
- Audit logging.

## Technical Architecture

The application follows a client-server architecture.

The browser provides the user interface and runs JavaScript modules. Requests are sent to the PHP API, which validates authentication and permissions, communicates with the MySQL/MariaDB database, and returns the required information.

## Project Information

- **Project Name:** PANTI WISMA ATARAXIS
- **Project Type:** Web-Based Rehabilitation Centre Management System
- **Main Domain:** Psychological Rehabilitation, Addiction Treatment, and Aftercare
- **Database:** `atraxix_rehab`
- **Documented Local URL:** `http://127.0.0.1:8085/`

## Future Development

Planned improvements include:

- Enhanced production security.
- User account administration.
- Automated database backups.
- Improved scalability and pagination.
- Bilingual user documentation.

## Conclusion

PANTI WISMA ATARAXIS provides a centralized platform for managing patient information and rehabilitation-centre operations. It combines administrative management, treatment monitoring, document handling, reporting, and controlled access within one web application.

---

**Project Presentation Documentation**

Developed by: Abdalla Alhadi Abdalla

University: Universitas Muhammadiyah Pringsewu (UMPRI) Lampung
