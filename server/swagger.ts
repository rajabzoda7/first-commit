export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'RENTACAR Platform REST API',
    version: '1.0.0',
    description:
      'Production API for the RENTACAR luxury car rental platform covering JWT authentication, vehicle catalog, 3D model uploads, booking availability & reservations, payments, and admin analytics.',
  },
  servers: [{ url: '/', description: 'RENTACAR API Server' }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      LoginDto: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'alex.mercer@example.com' },
          password: { type: 'string', minLength: 8 },
        },
      },
      RegisterDto: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Jordan Vance' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          phone: { type: 'string', example: '+1 (310) 555-0182' },
          driverLicense: { type: 'string', example: 'CA-DL-882910' },
        },
      },
      CreateBookingDto: {
        type: 'object',
        required: ['carId', 'pickupDate', 'returnDate', 'pickupLocation', 'customerName', 'customerEmail', 'customerPhone'],
        properties: {
          carId: { type: 'string' },
          pickupDate: { type: 'string', format: 'date' },
          returnDate: { type: 'string', format: 'date' },
          pickupLocation: { type: 'string' },
          customerName: { type: 'string' },
          customerEmail: { type: 'string', format: 'email' },
          customerPhone: { type: 'string' },
          addons: {
            type: 'object',
            properties: {
              chauffeur: { type: 'boolean' },
              trackInsurance: { type: 'boolean' },
              conciergeDelivery: { type: 'boolean' },
            },
          },
          paymentMethod: { type: 'string', enum: ['CARD', 'WIRE', 'CONCIERGE_INVOICE'] },
          cardLast4: { type: 'string' },
          notes: { type: 'string' },
        },
      },
      CreateCarDto: {
        type: 'object',
        required: ['name', 'brand', 'model', 'year', 'pricePerDay', 'categoryId', 'transmission', 'fuelType'],
        properties: {
          name: { type: 'string' },
          brand: { type: 'string' },
          model: { type: 'string' },
          year: { type: 'integer' },
          pricePerDay: { type: 'number' },
          categoryId: { type: 'string' },
          transmission: { type: 'string' },
          fuelType: { type: 'string' },
          engine: { type: 'string' },
          horsepower: { type: 'integer' },
          topSpeedKmh: { type: 'integer' },
          acceleration0to100: { type: 'string' },
          seats: { type: 'integer' },
          color: { type: 'string' },
          description: { type: 'string' },
          mainImageUrl: { type: 'string' },
          exteriorImages: { type: 'array', items: { type: 'string' } },
          interiorImages: { type: 'array', items: { type: 'string' } },
          exteriorModelUrl: { type: 'string', nullable: true },
          interiorModelUrl: { type: 'string', nullable: true },
        },
      },
    },
  },
  tags: [
    { name: 'Authentication', description: 'Registration, JWT login, token refresh, and logout' },
    { name: 'Users', description: 'Authenticated user profile and account management' },
    { name: 'Cars', description: 'Public vehicle catalog, specs, 3D model metadata, and reviews' },
    { name: 'Categories', description: 'Vehicle categories and fleet classifications' },
    { name: 'Bookings', description: 'Availability validation, booking creation, and reservation history' },
    { name: 'Payments', description: 'Booking payment records and transaction verification' },
    { name: 'Uploads', description: 'Secure image and GLB/GLTF 3D model file uploads' },
    { name: 'Admin', description: 'Role-protected fleet, booking, user, and site settings administration' },
    { name: 'Analytics', description: 'Revenue statistics, fleet utilization, and booking metrics' },
  ],
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new customer account',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterDto' } } } },
        responses: { '201': { description: 'User registered with access and refresh tokens' }, '409': { description: 'Email already exists' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate user and issue JWT access & refresh tokens',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginDto' } } } },
        responses: { '200': { description: 'Authenticated session payload' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Authentication'],
        summary: 'Rotate refresh token and issue a fresh JWT access token',
        responses: { '200': { description: 'New token pair issued' }, '401': { description: 'Invalid or revoked refresh token' } },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Authentication'],
        summary: 'Revoke refresh token and terminate session',
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/api/users/me': {
      get: {
        tags: ['Users'],
        security: [{ BearerAuth: [] }],
        summary: 'Get authenticated user profile',
        responses: { '200': { description: 'Sanitized user profile' }, '401': { description: 'Unauthorized' } },
      },
      patch: {
        tags: ['Users'],
        security: [{ BearerAuth: [] }],
        summary: 'Update authenticated user profile or password',
        responses: { '200': { description: 'Updated profile' } },
      },
    },
    '/api/cars': {
      get: {
        tags: ['Cars'],
        summary: 'List vehicles with filtering and sorting',
        parameters: [
          { name: 'brand', in: 'query', schema: { type: 'string' } },
          { name: 'categoryId', in: 'query', schema: { type: 'string' } },
          { name: 'transmission', in: 'query', schema: { type: 'string' } },
          { name: 'fuelType', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'year', in: 'query', schema: { type: 'integer' } },
          { name: 'available', in: 'query', schema: { type: 'boolean' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['price_asc', 'price_desc', 'newest', 'popular'] } },
        ],
        responses: { '200': { description: 'Filtered array of vehicles' } },
      },
    },
    '/api/cars/{id}': {
      get: {
        tags: ['Cars'],
        summary: 'Get complete vehicle details including exterior/interior galleries, 3D model, and reviews',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Full vehicle record' }, '404': { description: 'Vehicle not found' } },
      },
    },
    '/api/cars/{id}/reviews': {
      post: {
        tags: ['Cars'],
        security: [{ BearerAuth: [] }],
        summary: 'Submit a customer review for a vehicle',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Review created' } },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List all vehicle categories',
        responses: { '200': { description: 'Categories list' } },
      },
    },
    '/api/bookings/check-availability': {
      get: {
        tags: ['Bookings'],
        summary: 'Check whether a vehicle has overlapping confirmed or pending reservations',
        parameters: [
          { name: 'carId', in: 'query', required: true, schema: { type: 'string' } },
          { name: 'pickupDate', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          { name: 'returnDate', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
        ],
        responses: { '200': { description: 'Availability result and calculated pricing' } },
      },
    },
    '/api/bookings': {
      get: {
        tags: ['Bookings'],
        security: [{ BearerAuth: [] }],
        summary: 'List reservations belonging to the authenticated user',
        responses: { '200': { description: 'User reservation history' } },
      },
      post: {
        tags: ['Bookings'],
        security: [{ BearerAuth: [] }],
        summary: 'Create a new vehicle reservation with overlap protection',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBookingDto' } } } },
        responses: { '201': { description: 'Booking created' }, '409': { description: 'Dates overlap existing reservation' } },
      },
    },
    '/api/bookings/{id}': {
      get: {
        tags: ['Bookings'],
        security: [{ BearerAuth: [] }],
        summary: 'Fetch single booking confirmation and payment record',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Booking details' } },
      },
    },
    '/api/bookings/{id}/cancel': {
      patch: {
        tags: ['Bookings'],
        security: [{ BearerAuth: [] }],
        summary: 'Cancel an active customer booking',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Booking cancelled' } },
      },
    },
    '/api/payments': {
      get: {
        tags: ['Payments'],
        security: [{ BearerAuth: [] }],
        summary: 'List payment transactions for authenticated user (or all for admin)',
        responses: { '200': { description: 'Payment records' } },
      },
    },
    '/api/uploads/image': {
      post: {
        tags: ['Uploads'],
        security: [{ BearerAuth: [] }],
        summary: 'Upload vehicle exterior/interior image (.jpg, .png, .webp)',
        responses: { '201': { description: 'Uploaded image URL' }, '400': { description: 'Unsupported image type' } },
      },
    },
    '/api/uploads/model3d': {
      post: {
        tags: ['Uploads'],
        security: [{ BearerAuth: [] }],
        summary: 'Upload interactive 3D vehicle model (.glb, .gltf)',
        responses: { '201': { description: 'Uploaded 3D model URL and file size' }, '400': { description: 'Unsupported 3D format' } },
      },
    },
    '/api/admin/cars': {
      get: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'List all vehicles including inactive fleet items',
        responses: { '200': { description: 'Complete fleet list' } },
      },
      post: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Create a new vehicle in the catalog',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateCarDto' } } } },
        responses: { '201': { description: 'Vehicle created' } },
      },
    },
    '/api/admin/cars/{id}': {
      patch: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Update vehicle specifications, pricing, images, 3D model, or status',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Vehicle updated' } },
      },
      delete: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Delete a vehicle from the catalog',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Vehicle deleted' } },
      },
    },
    '/api/admin/bookings': {
      get: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'List all platform reservations with customer and vehicle details',
        responses: { '200': { description: 'All bookings' } },
      },
    },
    '/api/admin/bookings/{id}/status': {
      patch: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Approve, reject, cancel, or complete a reservation',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Status updated' } },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'List all registered users with booking counts',
        responses: { '200': { description: 'Users list' } },
      },
    },
    '/api/admin/users/{id}': {
      patch: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Activate, suspend, or update user role',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'User updated' } },
      },
    },
    '/api/admin/settings': {
      put: {
        tags: ['Admin'],
        security: [{ BearerAuth: [] }],
        summary: 'Update global website settings',
        responses: { '200': { description: 'Settings saved' } },
      },
    },
    '/api/analytics/overview': {
      get: {
        tags: ['Analytics'],
        security: [{ BearerAuth: [] }],
        summary: 'Retrieve fleet utilization, revenue series, and booking analytics',
        responses: { '200': { description: 'Analytics payload' } },
      },
    },
  },
};
