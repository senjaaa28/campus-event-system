const eventService = require('../services/eventService');

async function list(req, res) {
  const events = await eventService.listEvents();
  res.status(200).json(events);
}

async function detail(req, res) {
  const event = await eventService.getEvent(req.params.id);
  res.status(200).json(event);
}

async function create(req, res) {
  const event = await eventService.createEvent(req.body, req.user.userId);
  res.status(201).json(event);
}

async function update(req, res) {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.status(200).json(event);
}

async function remove(req, res) {
  const result = await eventService.deleteEvent(req.params.id);
  res.status(200).json(result);
}

module.exports = { list, detail, create, update, remove };
