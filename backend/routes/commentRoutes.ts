  import { Router } from 'express';
  import {
    getComments,
    getComment,
    createComment,
    updateComment,
    deleteComment,
    getCommentsByTask,
    getCommentsByUser
  } from '../controllers/commentController';
  import { authenticate } from '../middlewares/Auth';

  const router = Router();

  router.use(authenticate);

  router.get('/', getComments);           
  router.post('/', createComment);        
  router.get('/:id', getComment);         
  router.put('/:id', updateComment);      
  router.delete('/:id', deleteComment);   

  router.get('/task/:taskId', getCommentsByTask);    
  router.get('/user/:userId', getCommentsByUser);    

  export default router; 