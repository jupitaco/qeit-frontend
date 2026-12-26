export type StatusAndMessage = {
  success: boolean;
  statusCode: number;
  message: string;
};

export type GetOptions = {
  method: "GET";
  url: string;
};

export type PostOptions<T> = {
  method: "POST";
  url: string;
  body: T | undefined;
};

export type PutOptions<T> = {
  method: "PUT";
  url: string;
  body: T;
};

export type PatchOptions<T> = {
  method: "PATCH";
  url: string;
  body: T;
};

export type DeleteOptions = {
  method: "DELETE";
  url: string;
};

export type OptionsType<T> =
  | GetOptions
  | PostOptions<T>
  | PutOptions<T>
  | PatchOptions<T>
  | DeleteOptions;

export type ApiError = {
  code: number;
  message: string;
  description: string;
};

export type ResponseType<R> =
  | {
      ok: true;
      status: number;
      body: R;
      qeitSid?: string;
    }
  | {
      ok: false;
      status: number;
      body: ApiError;
    };
