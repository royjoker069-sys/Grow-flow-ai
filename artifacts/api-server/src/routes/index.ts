import { Router, type IRouter } from "express";
import healthRouter from "./health";
import contentRouter from "./content";
import hooksRouter from "./hooks";
import subscriptionRouter from "./subscription";
import paymentRouter from "./payment";
import ideasRouter from "./ideas";
import strategyRouter from "./strategy";
import supportRouter from "./support";
import settingsRouter from "./settings";
import favoritesRouter from "./favorites";
import referralRouter from "./referral";
import trendsRouter from "./trends";
import improveCompetitorRouter from "./improve-competitor";
import earlyAccessRouter from "./early-access";
import bioRouter from "./bio";
import captionRouter from "./caption";

const router: IRouter = Router();

router.use(healthRouter);
router.use(subscriptionRouter);
router.use(paymentRouter);
router.use(contentRouter);
router.use(hooksRouter);
router.use(ideasRouter);
router.use(strategyRouter);
router.use(supportRouter);
router.use(settingsRouter);
router.use(favoritesRouter);
router.use(referralRouter);
router.use(trendsRouter);
router.use(improveCompetitorRouter);
router.use(earlyAccessRouter);
router.use(bioRouter);
router.use(captionRouter);

export default router;
