import express from 'express';
import pool from './db.js';

export const createInventoryDeductHandler = (database) => async (req, res) => {
  const itemId = Number(req.body.itemId);
  const warehouseId = Number(req.body.warehouseId);
  const quantity = Number(req.body.quantity);

  if (!Number.isInteger(itemId) || itemId <= 0
      || !Number.isInteger(warehouseId) || warehouseId <= 0
      || !Number.isFinite(quantity) || quantity <= 0) {
    return res.status(400).json({success: false, error: 'Invalid inventory deduction.'});
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await database.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.execute(
      'SELECT quantity FROM inventory WHERE item_id = ? AND warehouse_id = ? FOR UPDATE',
      [itemId, warehouseId]
    );
    if (rows.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({success: false, error: 'Inventory record not found for this warehouse.'});
    }

    const currentStock = Number(rows[0].quantity);
    if (!Number.isFinite(currentStock) || currentStock < quantity) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({
        success: false,
        error: `Insufficient stock. Available: ${currentStock}, Requested: ${quantity}`
      });
    }

    const newStock = currentStock - quantity;
    await connection.execute(
      'UPDATE inventory SET quantity = ? WHERE item_id = ? AND warehouse_id = ?',
      [newStock, itemId, warehouseId]
    );
    await connection.execute(
      `INSERT INTO inventory_transactions
       (item_id, warehouse_id, shelf_id, quantity, transaction_type, notes, created_at)
       VALUES (?, ?, NULL, ?, 'OUT', 'Inventory deduction', NOW())`,
      [itemId, warehouseId, -quantity]
    );
    await connection.commit();
    transactionStarted = false;

    if (req.io) req.io.emit('stockUpdated', {itemId, warehouseId, newStock});
    return res.status(200).json({success: true, message: 'Stock successfully updated.', newStock});
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Unable to roll back inventory deduction:', rollbackError);
      }
    }
    console.error('Unable to deduct inventory:', error);
    return res.status(500).json({success: false, error: 'Unable to complete inventory deduction.'});
  } finally {
    connection?.release();
  }
};

const router = express.Router();
router.post('/deduct', createInventoryDeductHandler(pool));

export default router;