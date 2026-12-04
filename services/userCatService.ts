import AsyncStorage from '@react-native-async-storage/async-storage';
import {decode as decodeBase64,encode as encodeBase64} from 'base64-arraybuffer';
import {decodeCatPng} from '../shared/catPng';
import {createUserCatClient} from './userCatClient';

export const userCatClient=createUserCatClient({
  storage:AsyncStorage,
  decodeAvatar(uri){return decodeCatPng(new Uint8Array(decodeBase64(uri.slice('data:image/png;base64,'.length))));},
  async load(uri,signal){
    const response=await fetch(uri,{signal,headers:{Accept:'image/png'}});
    if(!response.ok)throw new Error('Cat source unavailable');
    const contentLength=Number(response.headers.get('content-length'));
    if(contentLength>1_000_000)throw new Error('Cat source too large');
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength>1_000_000)throw new Error('Cat source too large');
    const image=decodeCatPng(new Uint8Array(bytes));
    const avatarUri=`data:image/png;base64,${encodeBase64(bytes)}`;
    return {avatarUri,image};
  },
});
