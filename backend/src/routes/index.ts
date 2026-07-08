import { Router } from 'express';
import { ImportController } from '../controllers/import.controller';
import { MappingController } from '../controllers/mapping.controller';
import { uploadMiddleware } from '../middlewares/upload.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { AnalyzeRequestSchema, ExtractRequestSchema } from '../validators/import.validator';

const router = Router();

// GET /health
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// POST /upload
router.post('/upload', uploadMiddleware.single('file'), ImportController.uploadFile);

// POST /analyze
router.post('/analyze', validateRequest(AnalyzeRequestSchema), MappingController.getSuggestions);

// POST /extract
router.post('/extract', validateRequest(ExtractRequestSchema), ImportController.executeImport);

// GET /progress/:jobId (SSE Stream)
router.get('/progress/:jobId', ImportController.connectProgress);

// GET /extract/results/:jobId (Get completed records results)
router.get('/extract/results/:jobId', ImportController.getImportResults);

export default router;
