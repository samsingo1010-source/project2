import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaderboardRouter from "./leaderboard";
import kickRouter from "./kick";
import authRouter from "./auth";
import pointsRouter from "./points";
import userRouter from "./user";
import adminRouter from "./admin";
import shopRouter from "./shop";
import giveawayRouter from "./giveaway";
import tournamentRouter from "./tournament";
import bonusHuntRouter from "./bonus-hunt";
import proxyRouter from "./proxy";
import contentRouter from "./content";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaderboardRouter);
router.use(kickRouter);
router.use(authRouter);
router.use(pointsRouter);
router.use(userRouter);
router.use(adminRouter);
router.use(shopRouter);
router.use(giveawayRouter);
router.use(tournamentRouter);
router.use(bonusHuntRouter);
router.use(proxyRouter);
router.use(contentRouter);

export default router;
