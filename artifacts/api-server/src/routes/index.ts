import { Router, type IRouter } from "express";
import healthRouter from "./health";
import contentRouter from "./content";
import hooksRouter from "./hooks";
import subscriptionRouter from "./subscription";

const router: IRouter = Router();

router.use(healthRouter);
router.use(subscriptionRouter);
router.use(contentRouter);
router.use(hooksRouter);

export default router;
