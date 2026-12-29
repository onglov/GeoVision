export type Axis = 'x' | 'y' | 'z';

export type OperationType = 'through_hole' | 'blind_hole' | 'remove_box';

export interface GeometryOperationBase {
  id: string;
  type: OperationType;
  label: string;
  color: string;
  enabled: boolean;
}

export interface ThroughHoleOperation extends GeometryOperationBase {
  type: 'through_hole';
  params: {
    axis: Axis;
    crossSectionSize: [number, number];
    crossSectionStart: [number, number];
  };
}

export interface BlindHoleOperation extends GeometryOperationBase {
  type: 'blind_hole';
  params: {
    axis: Axis;
    entryFace: 'min' | 'max';
    depth: number;
    crossSectionSize: [number, number];
    crossSectionStart: [number, number];
  };
}

export interface RemoveBoxOperation extends GeometryOperationBase {
  type: 'remove_box';
  params: {
    start: [number, number, number];
    size: [number, number, number];
  };
}

export type GeometryOperation = ThroughHoleOperation | BlindHoleOperation | RemoveBoxOperation;

