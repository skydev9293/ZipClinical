import { useState, useCallback } from 'react';
import axios, { AxiosResponse, AxiosError } from 'axios';
import { toast } from 'react-toastify';

const BASE_URL = 'https://api.zipclinical.com/api/v1';

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      window.location.href = '/signin';
    }
    return Promise.reject(error);
  }
);

interface CallbackOptions {
  successMessage?: string;
  errorMessage?: string;
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
}

export const useGetCallback = (url: string, options: CallbackOptions = {}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async (params?: any) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response: AxiosResponse = await apiClient.get(url, { 
        params,
        headers: {
          authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      setData(response.data);
      
      if (options.successMessage) {
        toast.success(options.successMessage);
      }
      
      if (options.onSuccess) {
        options.onSuccess(response.data);
      }
      
      return response.data;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || options.errorMessage || 'An error occurred';
      setError(errorMsg);
      toast.error(errorMsg);
      
      if (options.onError) {
        options.onError(err);
      }
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [url, options]);

  return [isLoading, fetchData, data, error] as const;
};

export const usePostCallback = (url: string, options: CallbackOptions = {}) => {
  const [isLoading, setIsLoading] = useState(false);

  const postData = useCallback(async (data: any) => {
    setIsLoading(true);
    
    try {
      const response: AxiosResponse = await apiClient.post(url, data, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (options.successMessage) {
        toast.success(options.successMessage);
      } else if (response.data?.message) {
        toast.success(response.data.message);
      }
      
      if (options.onSuccess) {
        options.onSuccess(response.data);
      }
      
      return response.data;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || options.errorMessage || 'An error occurred';
      toast.error(errorMsg);
      
      if (options.onError) {
        options.onError(err);
      }
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [url, options]);

  return [isLoading, postData] as const;
};

export const usePutCallback = (url: string, options: CallbackOptions = {}) => {
  const [isLoading, setIsLoading] = useState(false);

  const putData = useCallback(async (data: any) => {
    setIsLoading(true);
    
    try {
      const response: AxiosResponse = await apiClient.put(url, data, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (options.successMessage) {
        toast.success(options.successMessage);
      } else if (response.data?.message) {
        toast.success(response.data.message);
      }
      
      if (options.onSuccess) {
        options.onSuccess(response.data);
      }
      
      return response.data;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || options.errorMessage || 'An error occurred';
      toast.error(errorMsg);
      
      if (options.onError) {
        options.onError(err);
      }
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [url, options]);

  return [isLoading, putData] as const;
};

export const useDeleteCallback = (url: string, options: CallbackOptions = {}) => {
  const [isLoading, setIsLoading] = useState(false);

  const deleteData = useCallback(async (id?: string | number) => {
    setIsLoading(true);
    
    try {
      const deleteUrl = id ? `${url}/${id}` : url;
      const response: AxiosResponse = await apiClient.delete(deleteUrl, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      
      if (options.successMessage) {
        toast.success(options.successMessage);
      } else if (response.data?.message) {
        toast.success(response.data.message);
      }
      
      if (options.onSuccess) {
        options.onSuccess(response.data);
      }
      
      return response.data;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || options.errorMessage || 'An error occurred';
      toast.error(errorMsg);
      
      if (options.onError) {
        options.onError(err);
      }
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [url, options]);

  return [isLoading, deleteData] as const;
};