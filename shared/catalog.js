export const locations = [
  { id: 'kwun-tong', name: 'Kwun Tong 觀塘', lat: 22.312, lng: 114.225 },
  { id: 'central', name: 'Central 中環', lat: 22.283, lng: 114.158 },
  { id: 'sha-tin', name: 'Sha Tin 沙田', lat: 22.383, lng: 114.189 },
  { id: 'mong-kok', name: 'Mong Kok 旺角', lat: 22.32, lng: 114.169 },
  { id: 'tsuen-wan', name: 'Tsuen Wan 荃灣', lat: 22.372, lng: 114.113 },
];

export const pickupPoints = [
  {
    id: 'central-point',
    name: 'Central Parcel Studio',
    address: 'DEMO Unit 01, 20 Prototype Lane, Central',
    locationId: 'central',
  },
  {
    id: 'sha-tin-point',
    name: 'Sha Tin Neighbourhood Point',
    address: 'DEMO Unit 02, 30 Prototype Lane, Sha Tin',
    locationId: 'sha-tin',
  },
  {
    id: 'mong-kok-point',
    name: 'Mong Kok Parcel Studio',
    address: 'DEMO Unit 03, 40 Prototype Lane, Mong Kok',
    locationId: 'mong-kok',
  },
];

export const statuses = {
  pending_collection: 'Pending collection',
  collected: 'Collected',
  out_for_delivery: 'Out for delivery',
  to_pickup_point: 'On the way to pickup point',
  ready_for_pickup: 'Ready for pickup',
  delivered: 'Delivered',
  picked_up: 'Picked up',
};

export const flows = {
  doorstep: ['pending_collection', 'collected', 'out_for_delivery', 'delivered'],
  pickup: ['pending_collection', 'collected', 'to_pickup_point', 'ready_for_pickup', 'picked_up'],
};
export const isComplete = (status) => ['delivered', 'picked_up'].includes(status);
export const isReady = (status) => ['out_for_delivery', 'ready_for_pickup'].includes(status);
