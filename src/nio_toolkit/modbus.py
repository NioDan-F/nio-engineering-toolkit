"""Read-only Modbus TCP/RTU diagnostics. No device writes or polling."""
import argparse
import json
import socket
import struct
from dataclasses import dataclass


@dataclass(frozen=True)
class ReadRequest:
    unit: int
    function: int
    address: int
    count: int

    def validate(self):
        if not 1 <= self.unit <= 247 or self.function not in (3, 4):
            raise ValueError("Unit must be 1..247; only function 03/04 is supported.")
        if not 0 <= self.address <= 65535 or not 1 <= self.count <= 125 or self.address + self.count > 65536:
            raise ValueError("Invalid register address or count.")

    def pdu(self):
        self.validate()
        return struct.pack(">BHH", self.function, self.address, self.count)


def crc16(data):
    crc = 0xFFFF
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ 0xA001 if crc & 1 else crc >> 1
    return crc


def rtu_request(request):
    payload = bytes([request.unit]) + request.pdu()
    return payload + struct.pack("<H", crc16(payload))


def tcp_request(request, transaction=1):
    payload = request.pdu()
    return struct.pack(">HHHB", transaction, 0, len(payload) + 1, request.unit) + payload


def parse_pdu(request, pdu):
    if len(pdu) < 2:
        raise ValueError("Incomplete Modbus response.")
    if pdu[0] == request.function | 0x80:
        raise ValueError(f"Modbus exception {pdu[1]}.")
    if pdu[0] != request.function or pdu[1] != request.count * 2 or len(pdu) != 2 + request.count * 2:
        raise ValueError("Unexpected function, byte count or response length.")
    return list(struct.unpack(f">{request.count}H", pdu[2:]))


def parse_rtu(request, data):
    if len(data) < 5 or data[0] != request.unit:
        raise ValueError("Incomplete response or wrong unit ID.")
    if crc16(data[:-2]) != int.from_bytes(data[-2:], "little"):
        raise ValueError("CRC mismatch.")
    return parse_pdu(request, data[1:-2])


def receive_exact(sock, length):
    result = bytearray()
    while len(result) < length:
        chunk = sock.recv(length - len(result))
        if not chunk:
            raise ValueError("Connection closed before full response.")
        result.extend(chunk)
    return bytes(result)


def read_tcp(host, port, request, timeout=2.0):
    frame = tcp_request(request)
    with socket.create_connection((host, port), timeout=timeout) as sock:
        sock.settimeout(timeout)
        sock.sendall(frame)
        transaction, protocol, length, unit = struct.unpack(">HHHB", receive_exact(sock, 7))
        if transaction != 1 or protocol != 0 or unit != request.unit or not 2 <= length <= 254:
            raise ValueError("Invalid MBAP header.")
        return parse_pdu(request, receive_exact(sock, length - 1))


def read_rtu(port, request, baudrate=9600, parity="E", stopbits=1, timeout=2.0):
    try:
        import serial
    except ImportError as exc:
        raise ValueError("Install optional serial support: pip install '.[modbus]'") from exc
    frame = rtu_request(request)
    with serial.Serial(port, baudrate=baudrate, parity=parity, stopbits=stopbits,
                       bytesize=8, timeout=timeout, write_timeout=timeout) as connection:
        connection.reset_input_buffer()
        connection.write(frame)
        connection.flush()
        header = connection.read(3)
        if len(header) != 3:
            raise ValueError("Incomplete RTU response or timeout.")
        remaining = 2 if header[1] == request.function | 0x80 else request.count * 2 + 2
        return parse_rtu(request, header + connection.read(remaining))


def main():
    parser = argparse.ArgumentParser(description="Read-only Modbus register diagnostics. Use only on authorized equipment.")
    parser.add_argument("transport", choices=["tcp", "rtu"])
    parser.add_argument("target", help="TCP host or serial port, e.g. COM3")
    parser.add_argument("--port", type=int, default=502)
    parser.add_argument("--unit", type=int, default=1)
    parser.add_argument("--function", type=int, choices=[3, 4], default=3)
    parser.add_argument("--address", type=int, required=True, help="Zero-based register offset")
    parser.add_argument("--count", type=int, default=1)
    parser.add_argument("--baud", type=int, default=9600)
    parser.add_argument("--parity", choices=["N", "E", "O"], default="E")
    parser.add_argument("--stopbits", type=int, choices=[1, 2], default=1)
    parser.add_argument("--timeout", type=float, default=2)
    args = parser.parse_args()
    request = ReadRequest(args.unit, args.function, args.address, args.count)
    try:
        request.validate()
        if not 0 < args.timeout <= 60:
            raise ValueError("Timeout must be >0 and <=60 seconds.")
        result = read_tcp(args.target, args.port, request, args.timeout) if args.transport == "tcp" else read_rtu(args.target, request, args.baud, args.parity, args.stopbits, args.timeout)
        print(json.dumps([{"address": request.address + index, "uint16": value, "hex": f"{value:04X}"} for index, value in enumerate(result)], indent=2))
    except (OSError, ValueError) as exc:
        parser.exit(1, f"Error: {exc}\n")


if __name__ == "__main__":
    main()
