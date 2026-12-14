const express = require("express");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const app = express();
app.use(express.json());
const validId = value => Number.isInteger(Number(value)) && Number(value) > 0;
const validItem = (body = {}, partial = false) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "A JSON object is required";
  if (partial && !["sku", "name", "quantity"].some(key => body[key] !== undefined)) return "At least one item field is required";
  if ((!partial || body.sku !== undefined) && (typeof body.sku !== "string" || !body.sku.trim())) return "SKU is required";
  if ((!partial || body.name !== undefined) && (typeof body.name !== "string" || !body.name.trim())) return "Name is required";
  if (body.quantity !== undefined && (!Number.isInteger(body.quantity) || body.quantity < 0)) return "Quantity must be a non-negative integer";
};
app.get("/health", async (_req, res) => { try { await prisma.$queryRaw`SELECT 1`; res.json({status:"ok",database:"connected"}); } catch { res.status(503).json({error:"database unavailable"}); } });
app.post("/items", async (req, res) => {
  const error = validItem(req.body); if (error) return res.status(400).json({error});
  try { const item = await prisma.item.create({data:{sku:req.body.sku.trim(),name:req.body.name.trim(),quantity:req.body.quantity ?? 0}}); return res.status(201).json(item); }
  catch (e) { if (e.code === "P2002") return res.status(409).json({error:"SKU already exists"}); throw e; }
});
app.get("/items", async (req, res) => {
  const where = {};
  if (req.query.search) where.name = {contains:String(req.query.search), mode:"insensitive"};
  if (req.query.sku) where.sku = String(req.query.sku);
  res.json(await prisma.item.findMany({where,orderBy:{id:"asc"}}));
});
app.get("/items/:id", async (req, res) => { if (!validId(req.params.id)) return res.status(400).json({error:"Invalid item id"}); const item = await prisma.item.findUnique({where:{id:Number(req.params.id)}}); if (!item) return res.status(404).json({error:"Item not found"}); res.json(item); });
app.put("/items/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({error:"Invalid item id"});
  const error = validItem(req.body, true); if (error) return res.status(400).json({error});
  const id = Number(req.params.id);
  try { const item = await prisma.item.update({where:{id},data:{...req.body,sku:req.body.sku?.trim(),name:req.body.name?.trim()}}); res.json(item); }
  catch (e) { if (e.code === "P2025") return res.status(404).json({error:"Item not found"}); if (e.code === "P2002") return res.status(409).json({error:"SKU already exists"}); throw e; }
});
app.patch("/items/:id/adjust", async (req, res) => {
  const delta = req.body?.delta, id = Number(req.params.id);
  if (!validId(req.params.id)) return res.status(400).json({error:"Invalid item id"});
  if (!Number.isInteger(delta) || delta === 0) return res.status(400).json({error:"delta must be a non-zero integer"});
  const changed = await prisma.item.updateMany({where:{id,quantity:{gte:Math.max(0,-delta)}},data:{quantity:{increment:delta}}});
  if (!changed.count) { const exists = await prisma.item.findUnique({where:{id},select:{id:true}}); return res.status(exists ? 409 : 404).json({error:exists ? "Insufficient stock" : "Item not found"}); }
  res.json(await prisma.item.findUnique({where:{id}}));
});
app.delete("/items/:id", async (req, res) => { if (!validId(req.params.id)) return res.status(400).json({error:"Invalid item id"}); try { await prisma.item.delete({where:{id:Number(req.params.id)}}); res.status(204).end(); } catch (e) { if (e.code === "P2025") return res.status(404).json({error:"Item not found"}); throw e; } });
app.use((err, _req, res, _next) => { console.error(err.message); if (err instanceof SyntaxError && "body" in err) return res.status(400).json({error:"Invalid JSON"}); res.status(500).json({error:"Internal server error"}); });
if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log("StockRoom API listening"));
module.exports = {app, prisma};
