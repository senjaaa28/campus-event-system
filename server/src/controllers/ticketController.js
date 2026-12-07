const ticketService = require('../services/ticketService');

async function claim(req, res) {
  const ticket = await ticketService.claimTicket(req.params.id, req.user.userId);
  res.status(201).json(ticket);
}

async function myTickets(req, res) {
  const tickets = await ticketService.getMyTickets(req.user.userId);
  res.status(200).json(tickets);
}

async function checkIn(req, res) {
  const { ticket_code: ticketCode, event_id: eventId } = req.body || {};
  const ticket = await ticketService.checkIn(ticketCode, eventId, req.user.userId);
  res.status(200).json(ticket);
}

async function checkinHistory(req, res) {
  const history = await ticketService.getCheckinHistory(req.params.id);
  res.status(200).json(history);
}

async function cancel(req, res) {
  const result = await ticketService.cancelTicket(req.params.id, req.user.userId);
  res.status(200).json(result);
}

module.exports = { claim, myTickets, checkIn, checkinHistory, cancel };
