"""Local OS thumbnail providers. Input files stay on the selected computer."""
from __future__ import annotations
import ctypes
import os
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path
from .common import Error

def thumbnail(path: Path) -> tuple[str, bytes]:
    if sys.platform == "darwin":
        with tempfile.TemporaryDirectory(prefix="bridge-preview-") as tmp:
            dest = Path(tmp) / "preview.jpg"
            opts = {"stdout": subprocess.DEVNULL, "stderr": subprocess.DEVNULL, "timeout": 20}
            if path.suffix.lower() in {".heic",".heif",".tiff",".tif",".raw",".dng",".cr2",".nef",".psd",".ico",".jp2",".bmp"}:
                subprocess.run(["/usr/bin/sips","-s","format","jpeg","-Z","1000",str(path),"--out",str(dest)], **opts)
            else:
                subprocess.run(["/usr/bin/qlmanage","-t","-s","1000","-o",tmp,str(path)], **opts)
                source = next(Path(tmp).glob("*.png"), None)
                if source:
                    subprocess.run(["/usr/bin/sips","-s","format","jpeg","-Z","1000",str(source),"--out",str(dest)], **opts)
            if dest.is_file() and 0 < dest.stat().st_size < 1024*1024:return "image/jpeg",dest.read_bytes()
    if os.name == "nt":
        return "image/png", windows_thumbnail(path)
    raise Error("preview_unavailable", "这台电脑没有此类型的系统预览")

def windows_thumbnail(path: Path) -> bytes:
    import struct
    import zlib
    from ctypes import wintypes as wt
    win = ctypes.windll
    class SIZE(ctypes.Structure):
        _fields_ = [("cx",ctypes.c_long),("cy",ctypes.c_long)]
    class BITMAP(ctypes.Structure):
        _fields_=[("type",ctypes.c_long),("width",ctypes.c_long),("height",ctypes.c_long),("widthBytes",ctypes.c_long),("planes",wt.WORD),("bitsPerPixel",wt.WORD),("bits",ctypes.c_void_p)]
    ptr=ctypes.c_void_p()
    init=win.ole32.CoInitializeEx(None,2)
    try:
        guid=(ctypes.c_ubyte*16).from_buffer_copy(uuid.UUID("bcc18b79-ba16-442f-80c4-8a59c30c463b").bytes_le)
        hr=win.shell32.SHCreateItemFromParsingName(ctypes.c_wchar_p(str(path)),None,ctypes.byref(guid),ctypes.byref(ptr))
        if hr:raise Error("preview_unavailable","系统没有此文件的预览")
        methods=ctypes.cast(ptr,ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0]
        get=ctypes.WINFUNCTYPE(ctypes.c_long,ctypes.c_void_p,SIZE,ctypes.c_int,ctypes.POINTER(ctypes.c_void_p))(methods[3])
        handle=ctypes.c_void_p()
        try:
            hr=get(ptr,SIZE(720,720),8,ctypes.byref(handle))
            if hr or not handle:raise Error("preview_unavailable","系统没有此类型的缩略图")
            desc=BITMAP();win.gdi32.GetObjectW(handle,ctypes.sizeof(desc),ctypes.byref(desc))
            w,h=desc.width,desc.height
            if not (0<w<=2048 and 0<h<=2048):raise Error("preview_unavailable","无可用缩略图")
            header=ctypes.create_string_buffer(struct.pack("<IiiHHIIiiII",40,w,-h,1,32,0,0,0,0,0,0))
            pixels=ctypes.create_string_buffer(w*h*4)
            win.user32.GetDC.restype=ctypes.c_void_p;dc=ctypes.c_void_p(win.user32.GetDC(None))
            try:count=win.gdi32.GetDIBits(dc,handle,0,h,pixels,header,0)
            finally:win.user32.ReleaseDC(None,dc)
            if count!=h:raise Error("preview_unavailable","系统缩略图读取失败")
            b=pixels.raw;rgb=bytearray(w*h*3)
            rgb[0::3],rgb[1::3],rgb[2::3]=b[2::4],b[1::4],b[0::4]
            def chunk(name,data):return struct.pack(">I",len(data))+name+data+struct.pack(">I",zlib.crc32(name+data))
            compressed=zlib.compress(b"".join(b"\0"+rgb[y*w*3:(y+1)*w*3] for y in range(h)))
            return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",w,h,8,2,0,0,0))+chunk(b"IDAT",compressed)+chunk(b"IEND",b"")
        finally:
            if handle:win.gdi32.DeleteObject(handle)
            ctypes.WINFUNCTYPE(ctypes.c_ulong,ctypes.c_void_p)(methods[2])(ptr)
    finally:
        if init>=0:win.ole32.CoUninitialize()
