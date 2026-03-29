const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TaskFlow API',
      version: '1.0.0',
      description: `
## TaskFlow REST API

A scalable REST API with JWT authentication and role-based access control.

### Features
- **Authentication**: Register, login, JWT access tokens, refresh tokens
- **Role-Based Access**: \`user\` and \`admin\` roles
- **Tasks CRUD**: Full create/read/update/delete with filters & pagination
- **Admin Panel**: User management endpoints (admin only)

### Authentication
Use the \`/api/v1/auth/login\` endpoint to obtain a JWT token, then click **Authorize** and enter:
\`Bearer <your_token>\`
      `,
      contact: {
        name: 'TaskFlow API Support',
        email: 'support@taskflow.com',
      },
    },
    servers: [
      { url: 'http://localhost:5000', description: 'Development Server' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter: Bearer <JWT token>',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id:         { type: 'string', format: 'uuid' },
            name:       { type: 'string' },
            email:      { type: 'string', format: 'email' },
            role:       { type: 'string', enum: ['user', 'admin'] },
            is_active:  { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Task: {
          type: 'object',
          properties: {
            id:          { type: 'string', format: 'uuid' },
            title:       { type: 'string' },
            description: { type: 'string' },
            status:      { type: 'string', enum: ['todo', 'in_progress', 'done'] },
            priority:    { type: 'string', enum: ['low', 'medium', 'high'] },
            due_date:    { type: 'string', format: 'date-time', nullable: true },
            user_id:     { type: 'string', format: 'uuid' },
            created_at:  { type: 'string', format: 'date-time' },
            updated_at:  { type: 'string', format: 'date-time' },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success:   { type: 'boolean' },
            message:   { type: 'string' },
            data:      { type: 'object' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success:   { type: 'boolean', example: false },
            message:   { type: 'string' },
            errors:    { type: 'array', items: { type: 'object' } },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
