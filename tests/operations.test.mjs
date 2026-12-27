import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adult,
  amount,
  initialOps,
  priced,
  request,
  settle,
  transition,
  wallet,
} from '../src/services/operations.ts';

const state = {
  ...initialOps,
  shops: [{ id: 'shop', owner: 'merchant', state: 'Aprobada' }],
  orders: [
    { id: '1', payment: 'Pagado', items: [{ productId: 'p', quantity: 2 }] },
  ],
  stock: [{ id: 'p', stock: 3 }],
  tickets: [
    {
      id: '1',
      storeId: 'shop',
      poolStatus: 'submitted',
      code: '5623',
      driverEarnings: 5,
      shopNet: 2640,
      orderTotal: 35.5,
    },
  ],
};
function deliver() {
  let s = transition(state, '1', 'preparing', 'merchant');
  assert.equal(s.orders[0].status, 'Preparando en negocio');
  s = transition(s, '1', 'available', 'merchant');
  s = transition(s, '1', 'accepted', 'a', 'Ana');
  assert.equal(transition(s, '1', 'accepted', 'b'), s);
  assert.equal(transition(s, '1', 'picked_up', 'b'), s);
  s = transition(s, '1', 'picked_up', 'a');
  assert.equal(transition(s, '1', 'delivered', 'a', '', '1234', true), s);
  assert.equal(transition(s, '1', 'delivered', 'a', '', '5623', false), s);
  s = transition(s, '1', 'delivered', 'a', '', '5623', true);
  assert.equal(transition(s, '1', 'delivered', 'a', '', '5623', true), s);
  assert.equal(s.orders[0].status, 'Entregado');
  return s;
}
test('comercio, asignación exclusiva y entrega con código', () => {
  assert.equal(transition(state, '1', 'available', 'merchant'), state);
  assert.equal(transition(state, '1', 'preparing', 'intruder'), state);
  const s = deliver();
  assert.equal(wallet(s, 'a').pending, 500);
  assert.equal(wallet(s, 'shop').pending, 2640);
  assert.equal(wallet(s, 'b').pending, 0);
});
test('un rechazo devuelve inventario y reembolsa exactamente una vez', () => {
  const s = transition(state, '1', 'cancelled', 'merchant');
  assert.equal(s.orders[0].payment, 'Reembolsado');
  assert.equal(s.stock[0].stock, 5);
  assert.equal(transition(s, '1', 'cancelled', 'merchant'), s);
});
const r = {
  id: 'r1',
  owner: 'a',
  state: 'Pendiente',
  cents: 400,
  destination: 'Test',
};
test('reservas de saldo y referencias de pago únicas', () => {
  const d = deliver();
  assert.equal(request(d, r), d);
  let s = { ...d, tickets: [{ ...d.tickets[0], validated: true }] };
  assert.equal(request(s, { ...r, cents: -50 }), s);
  s = request(s, r);
  assert.equal(wallet(s, 'a').available, 100);
  assert.equal(request(s, { ...r, id: 'r2' }), s);
  s = settle(s, 'r1', 'test-ref', true);
  assert.equal(settle(s, 'r1', 'again', true), s);
  assert.equal(wallet(s, 'a').paid, 400);
  s = request(s, { ...r, id: 'r2', cents: 100 });
  assert.equal(settle(s, 'r2', 'test-ref', true), s);
  s = settle(s, 'r2', 'rechazo', false);
  assert.equal(wallet(s, 'a').available, 100);
});
test('efectivo pendiente bloquea retiros', () => {
  const d = deliver();
  const s = {
    ...d,
    tickets: [{ ...d.tickets[0], validated: true, cash: true }],
  };
  assert.equal(wallet(s, 'a').cash, 3550);
  assert.equal(request(s, r), s);
  assert.equal(
    request({ ...s, tickets: [{ ...s.tickets[0], remitted: true }] }, r)
      .requests.length,
    1
  );
});
test('fechas, importes y promociones', () => {
  const now = new Date(2026, 11, 27);
  assert.equal(adult('28/12/2008', now), false);
  assert.equal(adult('27/12/2008', now), true);
  assert.equal(adult('31/02/2001', now), false);
  assert.equal(amount('5,40'), 540);
  assert.equal(amount('3.456'), -1);
  assert.equal(
    priced({ basePrice: 10, promo: 15, presentations: [{}] }).presentations[0]
      .price,
    8.5
  );
});
