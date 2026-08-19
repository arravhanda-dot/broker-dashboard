import { Router } from "express";
import { parseFilterParams } from "../queryParams.js";
import {
  getHero, getIntake, getStatewise, getPanels, getGapCards, getSourceCards, getZone, getGroupOptions,
} from "../analytics.js";
import { GROUPS } from "../groups.js";
import { VIEWS } from "../views.js";

const router = Router();

router.get("/meta", (req, res) => {
  res.json({
    views: VIEWS,
    groups: GROUPS.map((g) => ({ key: g.key, label: g.label, dynamic: !!g.dynamic, options: g.options || null })),
  });
});

router.get("/hero", (req, res) => {
  const { sel, q, day } = parseFilterParams(req);
  res.json(getHero({ sel, q, day }));
});

router.get("/intake", (req, res) => {
  const { sel, q, day } = parseFilterParams(req);
  res.json(getIntake({ sel, q, day }));
});

router.get("/statewise", (req, res) => {
  const { sel, q, day, split } = parseFilterParams(req);
  res.json(getStatewise({ sel, q, day, split }));
});

router.get("/panels", (req, res) => {
  const { sel, q, day, view, split } = parseFilterParams(req);
  res.json({ panels: getPanels({ view, sel, q, day, split }) });
});

router.get("/gap-cards", (req, res) => {
  const { sel, q, day, view } = parseFilterParams(req);
  res.json({ cards: getGapCards({ view, sel, q, day }) });
});

router.get("/source-cards", (req, res) => {
  const { sel, q, day } = parseFilterParams(req);
  res.json({ cards: getSourceCards({ sel, q, day }) });
});

router.get("/zone/:city", (req, res) => {
  const { sel, q, day } = parseFilterParams(req);
  res.json(getZone({ city: req.params.city, sel, q, day }));
});

router.get("/filters/:key", (req, res) => {
  const { sel, q, day } = parseFilterParams(req);
  res.json(getGroupOptions({ key: req.params.key, sel, q, day }));
});

export default router;
