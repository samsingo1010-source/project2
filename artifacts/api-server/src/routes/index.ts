import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaderboardRouter from "./leaderboard";
import kickRouter from "./kick";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(kickRouter);

export default router;
