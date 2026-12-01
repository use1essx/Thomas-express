const trimmed = (value) => (typeof value === 'string' ? value.trim() : value);

export function shipmentRequest(body = {}) {
  return {
    senderName: trimmed(body.senderName),
    senderPhone: trimmed(body.senderPhone),
    senderAddress: trimmed(body.senderAddress),
    originId: body.originId,
    receiverId: trimmed(body.receiverId),
    receiverName: trimmed(body.receiverName),
    receiverPhone: trimmed(body.receiverPhone),
    mode: body.mode,
    ...(body.mode === 'pickup'
      ? { pickupPointId: body.pickupPointId }
      : { destinationId: body.destinationId, receiverAddress: trimmed(body.receiverAddress) }),
    description: trimmed(body.description),
    weight: body.weight,
  };
}
