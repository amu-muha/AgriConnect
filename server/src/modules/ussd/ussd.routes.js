import express from 'express';
import * as service from './ussd.service.js';

const router = express.Router();

router.post('/ussd', service.handleUssd);

export default router;
