import struct
import unittest
from unittest.mock import patch, MagicMock
from nio_toolkit.modbus import ReadRequest, crc16, rtu_request, tcp_request, parse_rtu, read_tcp


class ModbusTests(unittest.TestCase):
    def setUp(self):
        self.r = ReadRequest(1, 3, 0, 2)

    def test_known_frames(self):
        self.assertEqual(rtu_request(self.r).hex(), "010300000002c40b")
        self.assertEqual(tcp_request(self.r).hex(), "000100000006010300000002")

    def test_rtu_response_crc(self):
        p = bytes.fromhex("01030400010002")
        raw = p + struct.pack("<H", crc16(p))
        self.assertEqual(parse_rtu(self.r, raw), [1, 2])
        with self.assertRaises(ValueError):
            parse_rtu(self.r, raw[:-1] + bytes([raw[-1] ^ 1]))

    def test_reject_out_of_range(self):
        for r in (ReadRequest(0, 3, 0, 1), ReadRequest(1, 6, 0, 1), ReadRequest(1, 3, 65535, 2)):
            with self.assertRaises(ValueError):
                tcp_request(r)

    @patch("nio_toolkit.modbus.socket.create_connection")
    def test_tcp_fragmented_response(self, connect):
        sock = MagicMock()
        connect.return_value.__enter__.return_value = sock
        sock.recv.side_effect = [bytes.fromhex("0001"), bytes.fromhex("0000000701"), bytes.fromhex("030400010002")]
        self.assertEqual(read_tcp("localhost", 502, self.r), [1, 2])
        sock.sendall.assert_called_once_with(tcp_request(self.r))

    @patch("nio_toolkit.modbus.socket.create_connection")
    def test_tcp_wrong_transaction(self, connect):
        sock = MagicMock()
        connect.return_value.__enter__.return_value = sock
        sock.recv.return_value = bytes.fromhex("00020000000701")
        with self.assertRaises(ValueError):
            read_tcp("localhost", 502, self.r)
