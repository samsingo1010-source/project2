import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaderboardRouter from "./leaderboard";
import kickRouter from "./kick";
import authRouter from "./auth";
import pointsRouter from "./points";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(kickRouter);
router.use(authRouter);
router.use(pointsRouter);

export default router;
